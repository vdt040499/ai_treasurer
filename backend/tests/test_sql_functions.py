"""Runs the real migration against a throwaway Postgres 17.

    docker run --rm -d -e POSTGRES_PASSWORD=test -p 127.0.0.1:55432:5432 postgres:17
    TEST_DATABASE_URL=postgresql://postgres:test@127.0.0.1:55432/postgres pytest

Every test runs in its own schema-reset database state, so never point this at real data.
"""
import os
import threading
from pathlib import Path

import pytest

DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
if not DATABASE_URL:
    pytest.skip("TEST_DATABASE_URL is not set", allow_module_level=True)

import psycopg
from psycopg.conninfo import conninfo_to_dict
from psycopg.types.json import Jsonb

if conninfo_to_dict(DATABASE_URL).get("host") not in ("localhost", "127.0.0.1"):
    pytest.exit("TEST_DATABASE_URL must be local: these tests drop the public schema", returncode=2)

BACKEND = Path(__file__).parent.parent
SCHEMA_FILES = [
    BACKEND / "tests/base_schema.sql",
    BACKEND / "sql/food_expense_metadata.sql",
    BACKEND / "sql/member_fee_schedules.sql",
    BACKEND / "sql/dashboard_performance.sql",
    BACKEND / "sql/dashboard_performance.sql",  # must be safe to run twice
]
SEED = """
insert into users (id, name, email, active) values
  (1, 'An', 'an@example.com', true), (2, 'Binh', 'b@example.com', true), (3, 'Cu', 'c@example.com', false);
insert into transactions (id, type, amount, user_id, status, order_code, transaction_date) values
  (1, 'INCOME', 200000, 1, 'COMPLETED', null, '2026-01-10'),
  (2, 'INCOME', 500000, null, 'COMPLETED', null, '2026-02-01'),
  (3, 'EXPENSE', 120000, null, 'COMPLETED', null, '2026-12-31 18:00'),
  (4, 'EXPENSE', 70000, null, 'COMPLETED', null, '2025-06-01'),
  (5, 'INCOME', 275000, 1, 'PENDING', 1001, '2026-02-02');
insert into debts (id, user_id, amount, description, is_fully_paid, created_at) values
  (1, 1, 30000, 'old', false, '2026-01-01'), (2, 1, 45000, 'new', false, '2026-01-02'),
  (3, 2, 10000, 'done', true, '2026-01-03');
insert into transaction_entries (transaction_id, user_id, type, amount, period_month) values
  (1, 1, 'FUND', 200000, '2026-01'), (1, 2, 'EXEMPT', 0, '2026-01'), (1, 1, 'FUND', 200000, '2025-12');
"""
ENTRIES = [
    {"type": "FUND", "amount": 200000, "period_month": "2026-02", "debt_id": None},
    {"type": "DEBT", "amount": 30000, "period_month": "2026-02", "debt_id": 1},
    {"type": "DEBT", "amount": 45000, "period_month": "2026-02", "debt_id": 2},
]


def connect():
    return psycopg.connect(DATABASE_URL, autocommit=True)


@pytest.fixture
def db():
    with connect() as conn:
        conn.execute("drop schema public cascade; create schema public")
        for path in SCHEMA_FILES:
            conn.execute(path.read_text())
        conn.execute(SEED)
        yield conn


def dashboard(db, year=2026):
    return db.execute("select get_dashboard(%s)", [year]).fetchone()[0]


def apply(conn, entries=ENTRIES, order_code=1001):
    return conn.execute(
        "select apply_payment(%s, %s, '2026-02-03')", [order_code, Jsonb(entries)]
    ).fetchone()[0]


def snapshot(db):
    return db.execute("""
        select (select status from transactions where id = 5),
               (select count(*) from transaction_entries where transaction_id = 5),
               (select count(*) from debts where is_fully_paid)
    """).fetchone()


def test_dashboard_totals_cover_all_years(db):
    stats = dashboard(db)["stats"]
    assert (stats["total_income"], stats["total_expense"], stats["balance"]) == (900000, 190000, 710000)


def test_dashboard_closing_balance_leaves_out_later_years(db):
    """The chart of a past year ends at the balance of that December."""
    db.execute("""
        insert into transactions (id, type, amount, user_id, status, transaction_date) values
          (6, 'EXPENSE', 40000, null, 'COMPLETED', '2027-01-01'),
          (7, 'INCOME', 230000, 2, 'COMPLETED', '2027-01-05'), (8, 'INCOME', 10000, null, 'COMPLETED', '2027-02-01'),
          (9, 'INCOME', 99000, null, 'PENDING', '2027-02-02');
        insert into transaction_entries (transaction_id, user_id, type, amount, period_month, debt_id) values
          (7, 2, 'FUND', 150000, '2026-12', null), (7, 2, 'FUND', 50000, '2027-01', null),
          (7, 2, 'DEBT', 30000, '2027-01', 3);
    """)
    stats = {year: dashboard(db, year)["stats"] for year in (2025, 2026, 2027)}
    assert stats[2027]["closing_balance"] == stats[2027]["balance"] == 710000 - 40000 + 200000 + 10000
    assert stats[2026]["closing_balance"] == 710000  # the day a payment arrives counts, not the month it is for
    assert stats[2025]["closing_balance"] == -70000
    assert {s["first_year"] for s in stats.values()} == {2025}


def test_dashboard_without_transactions(db):
    db.execute("truncate transactions, transaction_entries, debts")
    assert dashboard(db)["stats"] == {
        "total_income": 0, "total_expense": 0, "balance": 0, "closing_balance": 0, "first_year": None,
    }


def test_dashboard_lists_only_the_requested_year(db):
    assert [t["id"] for t in dashboard(db)["transactions"]] == [3, 2, 1]


def test_dashboard_dish_orders_cover_all_years(db):
    """Otherwise the dish list would start empty at New Year."""
    db.execute("""
        update transactions set food_name = 'Pizza', restaurant_name = 'Shop', source_url = 'https://x' where id = 4;
        insert into transactions (id, type, amount, status, transaction_date) values
          (6, 'EXPENSE', 50000, 'PENDING', '2026-03-01'), (7, 'EXPENSE', 0, 'COMPLETED', '2026-03-02');
    """)
    orders = dashboard(db, 2027)["dish_orders"]
    assert [o["transaction_date"][:10] for o in orders] == ["2026-12-31", "2025-06-01"]
    assert orders[1] == {
        "description": None, "food_name": "Pizza", "restaurant_name": "Shop", "source_url": "https://x",
        "transaction_date": "2025-06-01T00:00:00",
    }


def test_dashboard_entries_include_earlier_years(db):
    """Otherwise a month left unpaid would be forgotten at New Year."""
    assert {e["period_month"] for e in dashboard(db)["entries"]} == {"2025-12", "2026-01"}
    assert {e["period_month"] for e in dashboard(db, 2025)["entries"]} == {"2025-12"}


def test_dashboard_hides_inactive_users_and_emails(db):
    data = dashboard(db)
    assert [u["id"] for u in data["users"]] == [1, 2]
    assert "example.com" not in str(data)


def test_dashboard_debts(db):
    data = dashboard(db)
    assert [d["description"] for d in data["unpaid_debts"]] == ["old", "new"]
    assert data["paid_debts"][0]["user"] == {"id": 2, "name": "Binh"}


def test_dashboard_transactions_say_what_they_paid_for(db):
    apply(db)
    entries = {t["id"]: t["entries"] for t in dashboard(db)["transactions"]}
    assert entries[5] == [
        {"type": "FUND", "amount": 200000, "period_month": "2026-02", "description": None},
        {"type": "DEBT", "amount": 30000, "period_month": "2026-02", "description": "old"},
        {"type": "DEBT", "amount": 45000, "period_month": "2026-02", "description": "new"},
    ]
    assert [e["type"] for e in entries[1]] == ["FUND", "FUND"]  # no EXEMPT
    assert entries[2] == entries[3] == []


def test_dashboard_with_no_rows_returns_empty_lists(db):
    data = dashboard(db, 2020)
    assert data["transactions"] == [] and data["entries"] == []


def test_payment_is_recorded(db):
    assert apply(db) == {"transaction_id": 5, "already_processed": False}
    assert snapshot(db) == ("COMPLETED", 3, 3)


def test_retry_does_not_record_twice(db):
    apply(db)
    assert apply(db)["already_processed"] is True
    assert snapshot(db) == ("COMPLETED", 3, 3)


def test_simultaneous_webhooks_record_once(db):
    results = []

    def run():
        with connect() as conn:
            results.append(apply(conn)["already_processed"])

    threads = [threading.Thread(target=run) for _ in range(5)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert sorted(results) == [False, True, True, True, True]
    assert snapshot(db) == ("COMPLETED", 3, 3)


@pytest.mark.parametrize("change, sqlstate", [
    ("update debts set is_fully_paid = true where id = 2", "PT409"),
    ("insert into transaction_entries (user_id, type, amount, period_month) values (1, 'FUND', 1, '2026-02')", "PT409"),
    ("update transactions set amount = 1000 where id = 5", "PT400"),
])
def test_conflict_changes_nothing(db, change, sqlstate):
    db.execute(change)
    before = snapshot(db)
    with pytest.raises(psycopg.Error) as error:
        apply(db)
    assert error.value.sqlstate == sqlstate
    assert snapshot(db) == before


def test_unknown_order(db):
    with pytest.raises(psycopg.Error) as error:
        apply(db, order_code=42)
    assert error.value.sqlstate == "PT404"


def test_order_code_is_unique(db):
    with pytest.raises(psycopg.errors.UniqueViolation):
        db.execute("insert into transactions (order_code) values (1001)")


@pytest.mark.parametrize("role, allowed", [("anon", False), ("authenticated", False), ("service_role", True)])
def test_only_the_backend_role_can_call_the_functions(db, role, allowed):
    for signature in ("get_dashboard(integer)", "apply_payment(bigint, jsonb, date)"):
        assert db.execute("select has_function_privilege(%s, %s, 'execute')", [role, signature]).fetchone()[0] is allowed

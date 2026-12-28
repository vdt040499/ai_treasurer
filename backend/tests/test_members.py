from datetime import date

from app.domain.members import build_member_summaries

TODAY = date(2026, 3, 15)


def user(id=1):
    return {"id": id, "name": f"U{id}", "avatar": None, "created_at": "2026-01-05T00:00:00+00:00"}


def entry(type, month, amount=200_000, user_id=1):
    return {"user_id": user_id, "type": type, "amount": amount, "period_month": month}


def debt(amount, description, user_id=1):
    return {"user_id": user_id, "amount": amount, "description": description}


def summary(entries=(), debts=(), fees=(), year=2026, id=1):
    return build_member_summaries([user(id)], list(entries), list(debts), list(fees), year, TODAY)[0]


def test_unpaid_months_become_negative_debt():
    result = summary([entry("FUND", "2026-01")])
    assert result["contributions"] == ["2026-01"]
    assert result["debt_amount"] == -400_000
    assert result["fee_by_month"] == {"2026-01": 200_000, "2026-02": 200_000, "2026-03": 200_000}
    assert result["id"] == "1"
    assert result["created_at"] == "2026-01"


def test_exempt_month_is_not_owed():
    result = summary([entry("FUND", "2026-01"), entry("EXEMPT", "2026-02", 0), entry("FUND", "2026-03")])
    assert result["exempts"] == ["2026-02"]
    assert result["debt_amount"] == 0


def test_partial_payment_owes_the_difference():
    result = summary([entry("FUND", "2026-01"), entry("FUND", "2026-02"), entry("FUND", "2026-03", 50_000)])
    assert result["contributions"] == ["2026-01", "2026-02"]
    assert result["debt_amount"] == -150_000


def test_all_unpaid_debts_are_added_up():
    paid = [entry("FUND", f"2026-0{m}") for m in (1, 2, 3)]
    result = summary(paid, [debt(30_000, " tra sua "), debt(45_000, "com"), debt(5_000, None)])
    assert result["debt_amount"] == -80_000
    assert result["debt_description"] == "tra sua, com"


def test_obligation_starts_at_first_fee_month():
    fees = [{"id": 1, "user_id": 1, "monthly_fee": 100_000, "effective_from_month": "2026-03",
             "effective_to_month": None, "created_at": "2026-01-01"}]
    result = summary(fees=fees)
    assert result["fee_by_month"] == {"2026-03": 100_000}
    assert result["debt_amount"] == -100_000
    assert result["monthly_fee"] == 100_000


def test_admin_never_owes():
    assert summary(id=9)["debt_amount"] == 0


def test_past_year_covers_all_twelve_months():
    assert len(summary(year=2025)["fee_by_month"]) == 12

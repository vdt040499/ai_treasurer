from datetime import date

from app.domain.members import build_member_summaries

TODAY = date(2026, 3, 15)


def user(id=1):
    return {"id": id, "name": f"U{id}", "avatar": None, "created_at": "2026-01-05T00:00:00+00:00"}


def entry(type, month, amount=200_000, user_id=1):
    return {"user_id": user_id, "type": type, "amount": amount, "period_month": month}


def debt(amount, description, user_id=1):
    return {"user_id": user_id, "amount": amount, "description": description}


def summary(entries=(), debts=(), fees=(), year=2026, id=1, today=TODAY):
    return build_member_summaries([user(id)], list(entries), list(debts), list(fees), year, today)[0]


def schedule(start, end=None, fee=100_000):
    return {"id": 1, "user_id": 1, "monthly_fee": fee, "effective_from_month": start,
            "effective_to_month": end, "created_at": "2026-01-01"}


def paid_until(last_month):
    """FUND entries from January 2026 to the given month of 2026."""
    return [entry("FUND", f"2026-{m:02d}") for m in range(1, last_month + 1)]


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


NEW_YEAR = {"year": 2027, "today": date(2027, 1, 2)}


def test_unpaid_december_is_still_owed_in_january():
    result = summary(paid_until(11), **NEW_YEAR)
    assert result["debt_amount"] == -400_000
    unpaid = [m for m in result["fee_by_month"] if m not in result["contributions"]]
    assert unpaid == ["2026-12", "2027-01"]


def test_new_year_only_adds_the_january_fee():
    entries = [*paid_until(9), entry("FUND", "2026-10", 50_000), entry("EXEMPT", "2026-11", 0)]
    before = summary(entries, today=date(2026, 12, 31))["debt_amount"]
    after = summary(entries, **NEW_YEAR)["debt_amount"]
    assert before == -350_000
    assert after == before - 200_000


def test_paid_up_member_only_owes_january():
    assert summary(paid_until(12), **NEW_YEAR)["debt_amount"] == -200_000


def test_month_paid_ahead_in_december_counts_in_january():
    assert summary([*paid_until(12), entry("FUND", "2027-01")], **NEW_YEAR)["debt_amount"] == 0


def test_new_fee_from_january_does_not_hide_december():
    result = summary(paid_until(11), fees=[schedule("2027-01", fee=300_000)], **NEW_YEAR)
    assert result["debt_amount"] == -500_000


def test_months_before_the_first_record_are_not_owed():
    """New members get EXEMPT months, or a fee schedule that starts when they join."""
    assert summary([entry("FUND", "2026-12")], **NEW_YEAR)["debt_amount"] == -200_000
    assert summary(fees=[schedule("2026-12")], **NEW_YEAR)["debt_amount"] == -200_000

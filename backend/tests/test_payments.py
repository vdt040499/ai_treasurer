from datetime import date

import pytest

from app.domain.fees import monthly_fee, months_between
from app.domain.members import build_member_summaries
from app.domain.payments import allocate_payment

TODAY = date(2026, 3, 15)


def fund(month, amount=200_000):
    return {"type": "FUND", "amount": amount, "period_month": month, "debt_id": None}


def debt_entry(id, amount):
    return {"type": "DEBT", "amount": amount, "period_month": "2026-03", "debt_id": id}


def allocate(amount, covered_until="2026-03", debts=(), fees=(), today=TODAY):
    return allocate_payment(amount, covered_until, list(fees), list(debts), today)


def test_pays_missing_months_in_order():
    result = allocate(400_000, covered_until="2026-01")
    assert result.entries == [fund("2026-02"), fund("2026-03")]
    assert result.remaining == 0


def test_new_member_starts_in_january():
    assert allocate(200_000, covered_until=None).entries == [fund("2026-01")]


def test_missing_months_then_debts_oldest_first():
    debts = [{"id": 7, "amount": 30_000}, {"id": 8, "amount": 45_000}]
    result = allocate(275_000, covered_until="2026-02", debts=debts)
    assert result.entries == [fund("2026-03"), debt_entry(7, 30_000), debt_entry(8, 45_000)]
    assert result.remaining == 0


def test_stops_at_first_debt_it_cannot_cover():
    debts = [{"id": 7, "amount": 90_000}, {"id": 8, "amount": 10_000}]
    result = allocate(50_000, debts=debts)
    assert result.entries == []
    assert result.remaining == 50_000


def test_surplus_pays_next_month():
    assert allocate(200_000).entries == [fund("2026-04")]


def test_surplus_never_pays_an_already_covered_month_again():
    assert allocate(200_000, covered_until="2026-04").entries == [fund("2026-05")]


def test_zero_fee_months_are_recorded_without_using_money():
    fees = [{"id": 1, "monthly_fee": 0, "effective_from_month": "2026-02",
             "effective_to_month": "2026-02", "created_at": "2026-01-01"}]
    result = allocate(200_000, covered_until="2026-01", fees=fees)
    assert result.entries == [fund("2026-02", 0), fund("2026-03")]


def test_december_surplus_rolls_into_next_year():
    result = allocate(200_000, covered_until="2026-12", today=date(2026, 12, 28))
    assert result.entries == [fund("2027-01")]


def test_first_payment_starts_at_the_first_fee_month():
    fees = [{"id": 1, "monthly_fee": 100_000, "effective_from_month": "2026-03",
             "effective_to_month": None, "created_at": "2026-01-01"}]
    assert allocate(100_000, covered_until=None, fees=fees).entries == [fund("2026-03", 100_000)]


@pytest.mark.parametrize("last_paid", [None, "2026-10", "2026-11", "2026-12", "2027-01"])
@pytest.mark.parametrize("fee_from", [None, "2026-10", "2027-01"])
def test_paying_the_amount_shown_clears_it(last_paid, fee_from):
    """The dashboard and the payment split must agree on which months are open."""
    today = date(2027, 1, 2)
    fees = [{"id": 1, "user_id": 1, "monthly_fee": 100_000, "effective_from_month": fee_from,
             "effective_to_month": None, "created_at": "2026-01-01"}] if fee_from else []
    member = {"id": 1, "name": "U1", "avatar": None, "created_at": "2026-01-05"}
    paid_months = months_between("2026-09", last_paid) if last_paid else []
    entries = [{"user_id": 1, **fund(month, monthly_fee(fees, month))} for month in paid_months]

    def owed(entries):
        return -build_member_summaries([member], entries, [], fees, today.year, today)[0]["debt_amount"]

    payment = allocate(owed(entries), covered_until=last_paid, fees=fees, today=today)
    assert payment.remaining == 0
    assert owed([*entries, *({"user_id": 1, **e} for e in payment.entries)]) == 0

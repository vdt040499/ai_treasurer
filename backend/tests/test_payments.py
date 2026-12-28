from datetime import date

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

"""Decides how a member's payment is split between monthly fees and debts."""
from dataclasses import dataclass, field
from datetime import date
from typing import Any

from app.domain.fees import first_due_month, monthly_fee, next_month


@dataclass
class Allocation:
    remaining: int
    entries: list[dict[str, Any]] = field(default_factory=list)

    def add(self, type: str, amount: int, period_month: str, debt_id: int | None = None) -> None:
        self.entries.append(
            {"type": type, "amount": amount, "period_month": period_month, "debt_id": debt_id}
        )
        self.remaining -= amount


def allocate_payment(
    amount: int,
    covered_until: str | None,
    fee_schedules: list[dict[str, Any]],
    unpaid_debts: list[dict[str, Any]],
    today: date,
) -> Allocation:
    """
    Pay overdue months first, then debts, then one month ahead.

    Args:
        covered_until: latest month already paid or exempted, if any.
        fee_schedules: fee schedules of this member.
        unpaid_debts: unpaid debts of this member, oldest first.
    """
    current_month = f"{today:%Y-%m}"
    allocation = Allocation(remaining=amount)
    month = next_month(covered_until) if covered_until else first_due_month([], fee_schedules, today.year)

    while month <= current_month:
        fee = monthly_fee(fee_schedules, month)
        if fee > allocation.remaining:
            break
        allocation.add("FUND", fee, month)
        month = next_month(month)

    if allocation.remaining <= 0:
        return allocation

    for debt in unpaid_debts:
        # Debts are only ever paid in full, so stop at the first one that is too big.
        if debt["amount"] > allocation.remaining:
            break
        allocation.add("DEBT", debt["amount"], current_month, debt["id"])

    # `month` is already past next month when the member has prepaid.
    month_ahead = max(month, next_month(current_month))
    fee = monthly_fee(fee_schedules, month_ahead)
    if fee <= allocation.remaining:
        allocation.add("FUND", fee, month_ahead)

    return allocation

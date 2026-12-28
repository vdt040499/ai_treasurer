"""Builds the per-member contribution and debt summary shown on the dashboard."""
from collections import defaultdict
from datetime import date
from typing import Any

from app.constants import ADMIN_USER_ID
from app.domain.fees import first_due_month, monthly_fee, months_between

Row = dict[str, Any]


def _group_by_user(rows: list[Row]) -> dict[int, list[Row]]:
    groups: dict[int, list[Row]] = defaultdict(list)
    for row in rows:
        groups[row["user_id"]].append(row)
    return groups


def build_member_summaries(
    users: list[Row],
    entries: list[Row],
    unpaid_debts: list[Row],
    fee_schedules: list[Row],
    year: int,
    today: date,
) -> list[Row]:
    """
    Args:
        entries: FUND and EXEMPT transaction entries up to the end of the given year. Earlier
            years are needed because a month stays owed until it is paid.
        unpaid_debts: unpaid debts, oldest first. A member can have several.
    """
    entries_by_user = _group_by_user(entries)
    debts_by_user = _group_by_user(unpaid_debts)
    schedules_by_user = _group_by_user(fee_schedules)
    end_month = f"{year}-{today.month if year == today.year else 12:02d}"

    return [
        _summarize(
            user,
            entries_by_user[user["id"]],
            debts_by_user[user["id"]],
            schedules_by_user[user["id"]],
            year,
            end_month,
        )
        for user in users
    ]


def _summarize(
    user: Row, entries: list[Row], debts: list[Row], schedules: list[Row], year: int, end_month: str
) -> Row:
    paid_by_month: dict[str, int] = defaultdict(int)
    exempts = []
    for entry in entries:
        if entry["type"] == "FUND":
            paid_by_month[entry["period_month"]] += entry["amount"] or 0
        elif entry["type"] == "EXEMPT":
            exempts.append(entry["period_month"])

    start_month = first_due_month([*paid_by_month, *exempts], schedules, year)
    fee_by_month = {m: monthly_fee(schedules, m) for m in months_between(start_month, end_month)}

    contributions = []
    shortfall = 0
    for month, fee in fee_by_month.items():
        if month in exempts:
            continue
        if paid_by_month[month] >= fee:
            contributions.append(month)
        else:
            shortfall += fee - paid_by_month[month]

    owed = shortfall + sum(debt["amount"] or 0 for debt in debts)
    if user["id"] == ADMIN_USER_ID:
        owed = 0

    return {
        "id": str(user["id"]),
        "name": user["name"] or "",
        "avatar": user["avatar"],
        "created_at": (user["created_at"] or "")[:7],
        "contributions": contributions,
        "exempts": sorted(exempts),
        "monthly_fee": monthly_fee(schedules, end_month),
        "fee_by_month": fee_by_month,
        "debt_amount": -max(owed, 0),
        "debt_description": ", ".join(d["description"].strip() for d in debts if d["description"]),
    }

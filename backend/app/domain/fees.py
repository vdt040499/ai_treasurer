"""Monthly fee rules. Pure functions; months are "YYYY-MM" strings, which sort chronologically."""
from typing import Any

from app.constants import MONTHLY_FEE


def next_month(month: str) -> str:
    year, number = (int(part) for part in month.split("-"))
    return f"{year + 1}-01" if number == 12 else f"{year}-{number + 1:02d}"


def months_between(start: str, end: str) -> list[str]:
    """All months from start to end, both included."""
    months = []
    while start <= end:
        months.append(start)
        start = next_month(start)
    return months


def monthly_fee(schedules: list[dict[str, Any]], month: str) -> int:
    """Fee for one month, given the fee schedules of a single member."""
    matching = [
        s for s in schedules
        if s["effective_from_month"] <= month
        and (not s.get("effective_to_month") or s["effective_to_month"] >= month)
    ]
    if not matching:
        return MONTHLY_FEE
    latest = max(matching, key=lambda s: (s["effective_from_month"], s["created_at"], s["id"]))
    return int(latest["monthly_fee"])


def first_fee_month(schedules: list[dict[str, Any]]) -> str | None:
    return min((s["effective_from_month"] for s in schedules), default=None)

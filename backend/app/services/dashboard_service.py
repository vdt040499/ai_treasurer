"""Everything the dashboard shows, loaded with a single database round trip."""
from datetime import date
from typing import Any

from app.core.database import get_supabase_client
from app.domain.members import build_member_summaries


def get_dashboard(year: int | None = None) -> dict[str, Any]:
    today = date.today()
    year = year or today.year
    # Defined in sql/dashboard_performance.sql
    raw = get_supabase_client().rpc("get_dashboard", {"p_year": year}).execute().data
    return {
        "year": year,
        "stats": raw["stats"],
        "members": build_member_summaries(
            raw["users"], raw["entries"], raw["unpaid_debts"], raw["fee_schedules"], year, today
        ),
        "transactions": raw["transactions"],
        "paid_debts": raw["paid_debts"],
    }

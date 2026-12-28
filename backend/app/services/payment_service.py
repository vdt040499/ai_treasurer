"""Records completed PayOS payments."""
import logging
from datetime import date
from typing import Any

from postgrest.exceptions import APIError

from app.core.database import get_supabase_client
from app.domain.payments import allocate_payment

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 3
# Raised by apply_payment when the member's fund or debts changed after we read them
CONFLICT = "PT409"


class OrderNotFound(Exception):
    pass


def settle_order(order_code: int) -> dict[str, Any]:
    """Split a paid order into fees and debts. Safe to call again for the same order."""
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            return _settle(order_code)
        except APIError as error:
            if error.code != CONFLICT or attempt == MAX_ATTEMPTS:
                raise
            logger.warning("Order %s changed while settling, attempt %s", order_code, attempt)


def _settle(order_code: int) -> dict[str, Any]:
    client = get_supabase_client()
    rows = (
        client.table("transactions")
        .select(
            "id, amount, status, user_id, users("
            "debts(id, amount, created_at, is_fully_paid), "
            "member_fee_schedules(*), "
            "transaction_entries(type, period_month))"
        )
        .eq("order_code", order_code)
        .execute()
        .data
    )
    if not rows:
        raise OrderNotFound(order_code)

    transaction = rows[0]
    if transaction["status"] == "COMPLETED":
        return {"transaction_id": transaction["id"], "already_processed": True}

    member = transaction["users"]
    if not member:
        raise ValueError(f"Order {order_code} has no member")

    today = date.today()
    allocation = allocate_payment(
        amount=transaction["amount"],
        covered_until=max(
            (e["period_month"] for e in member["transaction_entries"]
             if e["type"] in ("FUND", "EXEMPT") and e["period_month"]),
            default=None,
        ),
        fee_schedules=member["member_fee_schedules"],
        unpaid_debts=sorted(
            (d for d in member["debts"] if not d["is_fully_paid"]),
            key=lambda d: (d["created_at"], d["id"]),
        ),
        today=today,
    )
    result = client.rpc("apply_payment", {
        "p_order_code": order_code,
        "p_entries": allocation.entries,
        "p_paid_date": today.isoformat(),
    }).execute().data
    logger.info(
        "Order %s settled: transaction=%s entries=%s unallocated=%s",
        order_code, result["transaction_id"], len(allocation.entries), allocation.remaining,
    )
    return result

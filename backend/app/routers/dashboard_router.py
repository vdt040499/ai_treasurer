"""Dashboard router endpoints."""
import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Query

from app.services.dashboard_service import get_dashboard

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("", response_model=dict[str, Any])
def read_dashboard(year: int | None = Query(None, ge=2000, le=2100)):
    """Stats, members, transactions and paid debts of one year (defaults to the current year)."""
    try:
        return get_dashboard(year)
    except Exception as e:
        logger.exception("Failed to load dashboard")
        raise HTTPException(status_code=500, detail="Failed to load dashboard") from e

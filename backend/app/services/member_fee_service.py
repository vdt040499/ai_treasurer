"""Reads member fee schedules. The rules for applying them live in app.domain.fees."""
from typing import Any, Dict, List

from app.domain.fees import monthly_fee
from app.services.base_service import BaseService


class MemberFeeService(BaseService):
    def __init__(self):
        super().__init__(table_name="member_fee_schedules")

    def get_fee_schedules(self, user_id: int) -> List[Dict[str, Any]]:
        return self.get_all(filters={"user_id": user_id})

    def get_monthly_fee(self, user_id: int, period_month: str) -> int:
        return monthly_fee(self.get_fee_schedules(user_id), period_month)

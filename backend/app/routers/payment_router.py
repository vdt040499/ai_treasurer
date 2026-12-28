"""Payment router endpoints."""
import logging
import os
import time
from datetime import datetime

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

from app.models.transaction_model import TransactionCreate
from app.services.payment_service import OrderNotFound, settle_order
from app.services.payos_service import PayOSService
from app.services.transaction_service import TransactionService

logger = logging.getLogger(__name__)

router = APIRouter()
payos_service = PayOSService()
transaction_service = TransactionService()


class CreatePaymentRequest(BaseModel):
    amount: int
    description: str
    user_id: int


@router.post("/create-link")
def create_payment(request: CreatePaymentRequest):
    # Milliseconds, so two members paying in the same second get different codes
    order_code = time.time_ns() // 1_000_000
    domain = os.environ.get("FRONTEND_URL")

    checkout_url = payos_service.create_payment_link(
        order_code=order_code,
        amount=request.amount,
        description=request.description,
        return_url=f"{domain}?status=success",
        cancel_url=f"{domain}?status=cancelled"
    )
    if not checkout_url:
        logger.error("Could not create payment link for order %s", order_code)
        raise HTTPException(status_code=500, detail="Không thể tạo link thanh toán")

    transaction = transaction_service.create_transaction(TransactionCreate(
        type="INCOME",
        description=request.description,
        amount=request.amount,
        user_id=request.user_id,
        order_code=order_code,
        transaction_date=datetime.now().strftime("%Y-%m-%d"),
        status="PENDING"
    ))
    if not transaction:
        logger.error("Could not save transaction for order %s", order_code)
        raise HTTPException(status_code=500, detail="Không thể tạo transaction")

    logger.info("Order %s created: transaction=%s", order_code, transaction["id"])
    return {"checkoutUrl": checkout_url, "orderCode": order_code, "transaction_id": transaction["id"]}


@router.post("/webhook")
async def payos_webhook(request: Request):
    # The signature is checked against the raw body, not the parsed JSON
    verified = payos_service.verify_webhook_data(await request.body())
    if not verified:
        raise HTTPException(status_code=400, detail="Invalid Webhook")

    order_code = verified.order_code
    try:
        result = await run_in_threadpool(settle_order, order_code)
    except OrderNotFound:
        logger.error("Webhook for unknown order %s", order_code)
        raise HTTPException(status_code=404, detail=f"Transaction not found for orderCode: {order_code}")
    except Exception as e:
        logger.exception("Could not settle order %s", order_code)
        raise HTTPException(status_code=500, detail="Webhook processing error") from e

    return {"success": True, "orderCode": order_code, "transaction_id": result["transaction_id"]}

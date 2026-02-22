"""Payment and subscription routes.

Supports both Razorpay (INR) and Stripe (USD) payment flows.
"""

import json
import logging
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from middleware.auth import get_current_user
from schemas.payment import (
    CreateOrderRequest,
    PlanInfo,
    RazorpayOrderResponse,
    RazorpayVerifyRequest,
    StripeCheckoutResponse,
)
from services.payment_service import (
    PLANS,
    create_razorpay_order,
    create_stripe_checkout,
    upgrade_user_plan,
    verify_razorpay_payment,
    verify_razorpay_webhook_signature,
    verify_stripe_webhook,
)

logger = logging.getLogger("crackit.payments")

router = APIRouter(prefix="/payments", tags=["Payments"])


# ── Plans ─────────────────────────────────────────────────────────────


@router.get(
    "/plans",
    summary="List available plans",
    response_model=Dict[str, PlanInfo],
)
async def list_plans() -> Dict[str, Any]:
    """Return all available subscription plans and their pricing.

    No authentication required.
    """
    return {
        plan_id: {
            "name": plan["name"],
            "price_inr": plan["price_inr"],
            "price_usd": plan["price_usd"],
            "features": plan["features"],
        }
        for plan_id, plan in PLANS.items()
    }


# ── Razorpay ──────────────────────────────────────────────────────────


@router.post(
    "/razorpay/create-order",
    summary="Create a Razorpay order",
    response_model=RazorpayOrderResponse,
)
async def razorpay_create_order(
    body: CreateOrderRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Create a Razorpay order for the requested plan.

    Returns order details needed by the frontend Razorpay checkout widget.
    """
    if body.plan_id not in PLANS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid plan_id: {body.plan_id}. Available plans: {', '.join(PLANS.keys())}",
        )

    try:
        order = create_razorpay_order(
            plan_id=body.plan_id,
            user_id=user["id"],
        )
    except RuntimeError as exc:
        logger.error("Razorpay configuration error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Payment service is not configured. Please contact support.",
        ) from exc
    except Exception as exc:
        logger.error("Failed to create Razorpay order: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create payment order. Please try again.",
        ) from exc

    return order


@router.post(
    "/razorpay/verify",
    summary="Verify Razorpay payment",
)
async def razorpay_verify(
    body: RazorpayVerifyRequest,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Verify a Razorpay payment signature and upgrade the user's plan.

    Called by the frontend after the user completes checkout.
    """
    try:
        is_valid = verify_razorpay_payment(
            payment_id=body.razorpay_payment_id,
            order_id=body.razorpay_order_id,
            signature=body.razorpay_signature,
        )
    except RuntimeError as exc:
        logger.error("Razorpay verification config error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Payment verification is not configured.",
        ) from exc

    if not is_valid:
        logger.warning(
            "Invalid Razorpay payment signature for user %s, order %s",
            user["id"],
            body.razorpay_order_id,
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment verification failed. Invalid signature.",
        )

    # Fetch the order from Razorpay to get the plan_id from notes
    try:
        from services.payment_service import _get_razorpay_client

        client = _get_razorpay_client()
        order = client.order.fetch(body.razorpay_order_id)
        plan_id = order.get("notes", {}).get("plan_id", "pro")
    except Exception:
        # Fallback: default to pro if we cannot fetch order details
        logger.warning(
            "Could not fetch Razorpay order %s to determine plan; defaulting to 'pro'",
            body.razorpay_order_id,
        )
        plan_id = "pro"

    await upgrade_user_plan(db=db, user_id=user["id"], plan_id=plan_id)

    return {
        "status": "ok",
        "message": f"Payment verified. Plan upgraded to {plan_id}.",
        "plan": plan_id,
    }


# ── Stripe ────────────────────────────────────────────────────────────


@router.post(
    "/stripe/create-checkout",
    summary="Create a Stripe checkout session",
    response_model=StripeCheckoutResponse,
)
async def stripe_create_checkout(
    body: CreateOrderRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Create a Stripe Checkout Session for the requested plan.

    Returns the session ID and redirect URL for the frontend.
    """
    if body.plan_id not in PLANS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid plan_id: {body.plan_id}. Available plans: {', '.join(PLANS.keys())}",
        )

    try:
        checkout = create_stripe_checkout(
            plan_id=body.plan_id,
            user_id=user["id"],
            user_email=user.get("email", ""),
        )
    except RuntimeError as exc:
        logger.error("Stripe configuration error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Payment service is not configured. Please contact support.",
        ) from exc
    except Exception as exc:
        logger.error("Failed to create Stripe checkout session: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create checkout session. Please try again.",
        ) from exc

    return checkout


# ── Webhooks ──────────────────────────────────────────────────────────


@router.post(
    "/stripe/webhook",
    summary="Handle Stripe webhook",
    include_in_schema=False,
)
async def stripe_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Receive and verify Stripe webhook events.

    This endpoint does **not** require authentication -- it validates the
    request using the Stripe webhook signature instead.

    Handles the ``checkout.session.completed`` event to upgrade users.
    """
    payload = await request.body()
    sig_header = request.headers.get("Stripe-Signature", "")

    if not sig_header:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Stripe-Signature header.",
        )

    try:
        event = verify_stripe_webhook(payload=payload, sig_header=sig_header)
    except RuntimeError as exc:
        logger.error("Stripe webhook config error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Webhook verification is not configured.",
        ) from exc
    except ValueError as exc:
        logger.warning("Stripe webhook signature invalid: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook signature.",
        ) from exc

    # Handle the event
    event_type = event.get("type") if isinstance(event, dict) else event.type

    if event_type == "checkout.session.completed":
        session = (
            event.get("data", {}).get("object", {})
            if isinstance(event, dict)
            else event.data.object
        )
        metadata = (
            session.get("metadata", {})
            if isinstance(session, dict)
            else session.metadata
        )
        user_id = metadata.get("user_id") if isinstance(metadata, dict) else getattr(metadata, "user_id", None)
        plan_id = metadata.get("plan_id") if isinstance(metadata, dict) else getattr(metadata, "plan_id", None)

        if user_id and plan_id:
            await upgrade_user_plan(db=db, user_id=user_id, plan_id=plan_id)
            logger.info(
                "Stripe webhook: upgraded user %s to plan %s",
                user_id,
                plan_id,
            )
        else:
            logger.warning(
                "Stripe checkout.session.completed missing metadata: user_id=%s, plan_id=%s",
                user_id,
                plan_id,
            )
    else:
        logger.info("Stripe webhook received unhandled event type: %s", event_type)

    return {"status": "ok"}


@router.post(
    "/razorpay/webhook",
    summary="Handle Razorpay webhook",
    include_in_schema=False,
)
async def razorpay_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Receive and verify Razorpay webhook events.

    This endpoint does **not** require authentication -- it validates the
    request using the Razorpay webhook signature instead.

    Handles the ``payment.authorized`` event to upgrade users.
    """
    payload = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")

    if not signature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing X-Razorpay-Signature header.",
        )

    try:
        is_valid = verify_razorpay_webhook_signature(
            payload=payload, signature=signature
        )
    except RuntimeError as exc:
        logger.error("Razorpay webhook config error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Webhook verification is not configured.",
        ) from exc

    if not is_valid:
        logger.warning("Invalid Razorpay webhook signature")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook signature.",
        )

    # Parse the event payload
    try:
        event = json.loads(payload)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON payload.",
        )

    event_type = event.get("event", "")

    if event_type == "payment.authorized":
        payment_entity = event.get("payload", {}).get("payment", {}).get("entity", {})
        notes = payment_entity.get("notes", {})
        user_id = notes.get("user_id")
        plan_id = notes.get("plan_id")

        if user_id and plan_id:
            await upgrade_user_plan(db=db, user_id=user_id, plan_id=plan_id)
            logger.info(
                "Razorpay webhook: upgraded user %s to plan %s",
                user_id,
                plan_id,
            )
        else:
            logger.warning(
                "Razorpay payment.authorized missing notes: user_id=%s, plan_id=%s",
                user_id,
                plan_id,
            )
    else:
        logger.info("Razorpay webhook received unhandled event: %s", event_type)

    return {"status": "ok"}

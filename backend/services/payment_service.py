"""Payment service — Razorpay and Stripe integration logic."""

from __future__ import annotations

import hashlib
import hmac
import logging
from typing import Any, Dict

import razorpay
import stripe
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from models.user import User

logger = logging.getLogger("crackit.payments")

settings = get_settings()

# ── Plan definitions ──────────────────────────────────────────────────

PLANS: Dict[str, Dict[str, Any]] = {
    "pro": {
        "name": "Pro",
        "price_inr": 79900,
        "price_usd": 999,
        "features": [
            "unlimited_ai",
            "all_companies",
            "mock_interviews",
        ],
    },
    "premium": {
        "name": "Premium",
        "price_inr": 149900,
        "price_usd": 1999,
        "features": [
            "unlimited_ai",
            "all_companies",
            "mock_interviews",
            "priority_support",
            "resume_review",
        ],
    },
}


def _get_razorpay_client() -> razorpay.Client:
    """Return a configured Razorpay client.

    Raises ``RuntimeError`` if the required API keys are not set.
    """
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise RuntimeError(
            "Razorpay API keys are not configured. "
            "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables."
        )
    return razorpay.Client(
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
    )


def _configure_stripe() -> None:
    """Set the Stripe API key globally.

    Raises ``RuntimeError`` if the key is missing.
    """
    if not settings.STRIPE_SECRET_KEY:
        raise RuntimeError(
            "Stripe secret key is not configured. "
            "Set STRIPE_SECRET_KEY environment variable."
        )
    stripe.api_key = settings.STRIPE_SECRET_KEY


# ── Public API ────────────────────────────────────────────────────────


def create_razorpay_order(plan_id: str, user_id: str) -> Dict[str, Any]:
    """Create a Razorpay order for the given plan.

    Parameters
    ----------
    plan_id:
        One of the keys in ``PLANS`` (e.g. ``"pro"``).
    user_id:
        The internal user id — stored in Razorpay order notes for
        reconciliation.

    Returns
    -------
    dict
        Contains ``order_id``, ``amount``, ``currency``, and ``key_id``
        ready for the frontend Razorpay checkout widget.
    """
    if plan_id not in PLANS:
        raise ValueError(f"Unknown plan: {plan_id}")

    plan = PLANS[plan_id]
    client = _get_razorpay_client()

    order_data = {
        "amount": plan["price_inr"],
        "currency": "INR",
        "notes": {
            "plan_id": plan_id,
            "user_id": user_id,
        },
    }

    order = client.order.create(data=order_data)
    logger.info(
        "Razorpay order created: order_id=%s, user=%s, plan=%s",
        order["id"],
        user_id,
        plan_id,
    )

    return {
        "order_id": order["id"],
        "amount": plan["price_inr"],
        "currency": "INR",
        "key_id": settings.RAZORPAY_KEY_ID,
    }


def create_stripe_checkout(
    plan_id: str, user_id: str, user_email: str
) -> Dict[str, Any]:
    """Create a Stripe Checkout Session for the given plan.

    Parameters
    ----------
    plan_id:
        One of the keys in ``PLANS``.
    user_id:
        Internal user id — stored in session metadata.
    user_email:
        Pre-fill the customer email in Stripe Checkout.

    Returns
    -------
    dict
        Contains ``session_id`` and ``url`` for redirect.
    """
    if plan_id not in PLANS:
        raise ValueError(f"Unknown plan: {plan_id}")

    _configure_stripe()
    plan = PLANS[plan_id]

    session = stripe.checkout.Session.create(
        payment_method_types=["card"],
        mode="payment",
        customer_email=user_email,
        line_items=[
            {
                "price_data": {
                    "currency": "usd",
                    "unit_amount": plan["price_usd"],
                    "product_data": {
                        "name": f"CrackIt AI — {plan['name']} Plan",
                        "description": ", ".join(plan["features"]),
                    },
                },
                "quantity": 1,
            }
        ],
        metadata={
            "plan_id": plan_id,
            "user_id": user_id,
        },
        success_url=f"{settings.FRONTEND_URL}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=f"{settings.FRONTEND_URL}/payment/cancel",
    )

    logger.info(
        "Stripe checkout session created: session_id=%s, user=%s, plan=%s",
        session.id,
        user_id,
        plan_id,
    )

    return {
        "session_id": session.id,
        "url": session.url,
    }


def verify_razorpay_payment(
    payment_id: str, order_id: str, signature: str
) -> bool:
    """Verify a Razorpay payment signature using HMAC SHA256.

    Parameters
    ----------
    payment_id:
        The ``razorpay_payment_id`` returned by Razorpay Checkout.
    order_id:
        The ``razorpay_order_id`` returned by Razorpay Checkout.
    signature:
        The ``razorpay_signature`` returned by Razorpay Checkout.

    Returns
    -------
    bool
        ``True`` if the signature is valid.
    """
    if not settings.RAZORPAY_KEY_SECRET:
        raise RuntimeError("Razorpay key secret is not configured.")

    message = f"{order_id}|{payment_id}"
    expected_signature = hmac.new(
        key=settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        msg=message.encode("utf-8"),
        digestmod=hashlib.sha256,
    ).hexdigest()

    return hmac.compare_digest(expected_signature, signature)


def verify_razorpay_webhook_signature(
    payload: bytes, signature: str
) -> bool:
    """Verify a Razorpay webhook request signature.

    Parameters
    ----------
    payload:
        Raw request body bytes.
    signature:
        Value of the ``X-Razorpay-Signature`` header.

    Returns
    -------
    bool
        ``True`` if the signature matches.
    """
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        raise RuntimeError("Razorpay webhook secret is not configured.")

    expected = hmac.new(
        key=settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
        msg=payload,
        digestmod=hashlib.sha256,
    ).hexdigest()

    return hmac.compare_digest(expected, signature)


def verify_stripe_webhook(payload: bytes, sig_header: str) -> Dict[str, Any]:
    """Verify a Stripe webhook signature and return the event object.

    Parameters
    ----------
    payload:
        Raw request body bytes.
    sig_header:
        Value of the ``Stripe-Signature`` header.

    Returns
    -------
    dict
        The verified Stripe event object.

    Raises
    ------
    ValueError
        If the webhook secret is not configured or the signature is invalid.
    """
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise RuntimeError("Stripe webhook secret is not configured.")

    _configure_stripe()

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except stripe.error.SignatureVerificationError as exc:
        logger.warning("Stripe webhook signature verification failed: %s", exc)
        raise ValueError("Invalid Stripe webhook signature.") from exc

    return event


async def upgrade_user_plan(
    db: AsyncSession, user_id: str, plan_id: str
) -> None:
    """Update a user's plan in the database.

    Parameters
    ----------
    db:
        An async SQLAlchemy session.
    user_id:
        The user's UUID as a string.
    plan_id:
        The plan to upgrade to (e.g. ``"pro"``, ``"premium"``).
    """
    stmt = (
        update(User)
        .where(User.id == user_id)
        .values(plan=plan_id)
    )
    await db.execute(stmt)
    await db.commit()
    logger.info("User %s upgraded to plan: %s", user_id, plan_id)

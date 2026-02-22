"""Pydantic schemas for payment endpoints."""

from typing import List

from pydantic import BaseModel, Field


class PlanInfo(BaseModel):
    """Public-facing plan information."""

    name: str
    price_inr: int = Field(..., description="Price in paise (INR smallest unit)")
    price_usd: int = Field(..., description="Price in cents (USD smallest unit)")
    features: List[str]


class CreateOrderRequest(BaseModel):
    """Request body for creating a Razorpay order or Stripe checkout."""

    plan_id: str = Field(..., min_length=1, description="Plan identifier, e.g. 'pro' or 'premium'")


class RazorpayOrderResponse(BaseModel):
    """Razorpay order details returned to the frontend."""

    order_id: str
    amount: int
    currency: str
    key_id: str


class StripeCheckoutResponse(BaseModel):
    """Stripe Checkout session details returned to the frontend."""

    session_id: str
    url: str


class RazorpayVerifyRequest(BaseModel):
    """Request body for verifying a Razorpay payment."""

    razorpay_payment_id: str = Field(..., min_length=1)
    razorpay_order_id: str = Field(..., min_length=1)
    razorpay_signature: str = Field(..., min_length=1)

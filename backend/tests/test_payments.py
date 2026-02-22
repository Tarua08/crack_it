"""Tests for the /api/payments endpoints.

These tests exercise:
- GET  /api/payments/plans                  -- list available plans (public)
- POST /api/payments/razorpay/create-order  -- create Razorpay order (auth required)
- POST /api/payments/stripe/create-checkout -- create Stripe checkout (auth required)
- Unauthenticated access to protected payment endpoints
"""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch

import pytest

pytestmark = pytest.mark.asyncio


# ── GET /api/payments/plans ───────────────────────────────────────────


class TestListPlans:
    """Tests for the plans listing endpoint."""

    async def test_list_plans_returns_plans(self, client):
        """GET /api/payments/plans should return available subscription plans."""
        response = await client.get("/api/payments/plans")

        assert response.status_code == 200
        data = response.json()
        # Should have at least 'pro' and 'premium' plans
        assert "pro" in data
        assert "premium" in data

    async def test_list_plans_structure(self, client):
        """Each plan should have name, price_inr, price_usd, and features."""
        response = await client.get("/api/payments/plans")

        assert response.status_code == 200
        data = response.json()

        for plan_id, plan_info in data.items():
            assert "name" in plan_info, f"Plan {plan_id} missing 'name'"
            assert "price_inr" in plan_info, f"Plan {plan_id} missing 'price_inr'"
            assert "price_usd" in plan_info, f"Plan {plan_id} missing 'price_usd'"
            assert "features" in plan_info, f"Plan {plan_id} missing 'features'"
            assert isinstance(plan_info["features"], list)

    async def test_list_plans_pro_pricing(self, client):
        """Pro plan should have expected pricing."""
        response = await client.get("/api/payments/plans")

        assert response.status_code == 200
        data = response.json()
        pro = data["pro"]
        assert pro["name"] == "Pro"
        assert pro["price_inr"] == 79900  # 799.00 INR in paise
        assert pro["price_usd"] == 999    # 9.99 USD in cents

    async def test_list_plans_premium_pricing(self, client):
        """Premium plan should have expected pricing."""
        response = await client.get("/api/payments/plans")

        assert response.status_code == 200
        data = response.json()
        premium = data["premium"]
        assert premium["name"] == "Premium"
        assert premium["price_inr"] == 149900
        assert premium["price_usd"] == 1999

    async def test_list_plans_no_auth_required(self, unauthenticated_client):
        """GET /api/payments/plans should work without authentication."""
        # Patch Firebase to avoid actual verification attempts on the public endpoint
        with patch("middleware.auth._get_firebase_app"):
            response = await unauthenticated_client.get("/api/payments/plans")

        assert response.status_code == 200


# ── POST /api/payments/razorpay/create-order ──────────────────────────


class TestRazorpayCreateOrder:
    """Tests for creating a Razorpay order."""

    @patch("routers.payments.create_razorpay_order")
    async def test_create_order_success(self, mock_create, client):
        """POST /api/payments/razorpay/create-order should return order details."""
        mock_create.return_value = {
            "order_id": "order_test_123",
            "amount": 79900,
            "currency": "INR",
            "key_id": "rzp_test_key",
        }

        response = await client.post(
            "/api/payments/razorpay/create-order",
            json={"plan_id": "pro"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["order_id"] == "order_test_123"
        assert data["amount"] == 79900
        assert data["currency"] == "INR"

    @patch("routers.payments.create_razorpay_order")
    async def test_create_order_invalid_plan(self, mock_create, client):
        """POST with an invalid plan_id should return 400."""
        response = await client.post(
            "/api/payments/razorpay/create-order",
            json={"plan_id": "nonexistent"},
        )

        assert response.status_code == 400
        assert "Invalid plan_id" in response.json()["detail"]

    @patch("routers.payments.create_razorpay_order")
    async def test_create_order_service_unavailable(self, mock_create, client):
        """If Razorpay is not configured, should return 503."""
        mock_create.side_effect = RuntimeError("Razorpay not configured")

        response = await client.post(
            "/api/payments/razorpay/create-order",
            json={"plan_id": "pro"},
        )

        assert response.status_code == 503

    async def test_create_order_requires_auth(self, unauthenticated_client):
        """POST /api/payments/razorpay/create-order without auth should return 401."""
        response = await unauthenticated_client.post(
            "/api/payments/razorpay/create-order",
            json={"plan_id": "pro"},
        )

        assert response.status_code == 401

    async def test_create_order_missing_plan_id(self, client):
        """POST with missing plan_id should return 422 (validation error)."""
        response = await client.post(
            "/api/payments/razorpay/create-order",
            json={},
        )

        assert response.status_code == 422


# ── POST /api/payments/stripe/create-checkout ─────────────────────────


class TestStripeCreateCheckout:
    """Tests for creating a Stripe checkout session."""

    @patch("routers.payments.create_stripe_checkout")
    async def test_create_checkout_success(self, mock_create, client):
        """POST /api/payments/stripe/create-checkout should return session details."""
        mock_create.return_value = {
            "session_id": "cs_test_abc123",
            "url": "https://checkout.stripe.com/pay/cs_test_abc123",
        }

        response = await client.post(
            "/api/payments/stripe/create-checkout",
            json={"plan_id": "pro"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["session_id"] == "cs_test_abc123"
        assert "url" in data
        assert data["url"].startswith("https://")

    @patch("routers.payments.create_stripe_checkout")
    async def test_create_checkout_invalid_plan(self, mock_create, client):
        """POST with an invalid plan_id should return 400."""
        response = await client.post(
            "/api/payments/stripe/create-checkout",
            json={"plan_id": "nonexistent"},
        )

        assert response.status_code == 400

    @patch("routers.payments.create_stripe_checkout")
    async def test_create_checkout_service_unavailable(self, mock_create, client):
        """If Stripe is not configured, should return 503."""
        mock_create.side_effect = RuntimeError("Stripe not configured")

        response = await client.post(
            "/api/payments/stripe/create-checkout",
            json={"plan_id": "premium"},
        )

        assert response.status_code == 503

    async def test_create_checkout_requires_auth(self, unauthenticated_client):
        """POST /api/payments/stripe/create-checkout without auth should return 401."""
        response = await unauthenticated_client.post(
            "/api/payments/stripe/create-checkout",
            json={"plan_id": "pro"},
        )

        assert response.status_code == 401

    @patch("routers.payments.create_stripe_checkout")
    async def test_create_checkout_premium_plan(self, mock_create, client):
        """POST with plan_id=premium should work."""
        mock_create.return_value = {
            "session_id": "cs_test_premium",
            "url": "https://checkout.stripe.com/pay/cs_test_premium",
        }

        response = await client.post(
            "/api/payments/stripe/create-checkout",
            json={"plan_id": "premium"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["session_id"] == "cs_test_premium"

    async def test_create_checkout_missing_plan_id(self, client):
        """POST with missing plan_id should return 422."""
        response = await client.post(
            "/api/payments/stripe/create-checkout",
            json={},
        )

        assert response.status_code == 422

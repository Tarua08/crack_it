"""Tests for the /api/auth endpoints.

These tests exercise:
- POST /api/auth/login   -- login with a (mocked) Firebase token
- POST /api/auth/signup  -- register a new user
- GET  /api/auth/me      -- fetch the current user profile
- PATCH /api/auth/me     -- update the current user profile
- Unauthenticated access -- verify 401 responses
"""

from __future__ import annotations

import uuid
from unittest.mock import AsyncMock, patch

import pytest
import pytest_asyncio

from tests.conftest import (
    TEST_USER_DISPLAY_NAME,
    TEST_USER_EMAIL,
    TEST_USER_FIREBASE_UID,
    TEST_USER_ID,
)

pytestmark = pytest.mark.asyncio


# ── POST /api/auth/login ──────────────────────────────────────────────


class TestLogin:
    """Tests for the login endpoint."""

    async def test_login_returns_user(self, client):
        """POST /api/auth/login with a valid (mocked) Firebase token
        should return a user object with the correct email."""
        response = await client.post("/api/auth/login")

        assert response.status_code == 200
        data = response.json()
        assert data["email"] == TEST_USER_EMAIL
        assert data["firebase_uid"] == TEST_USER_FIREBASE_UID

    async def test_login_creates_user_if_not_exists(self, client):
        """First login should create a user record and return it."""
        response = await client.post("/api/auth/login")

        assert response.status_code == 200
        data = response.json()
        # User should have an id (UUID) assigned
        assert "id" in data
        assert data["email"] == TEST_USER_EMAIL

    async def test_login_idempotent(self, client):
        """Calling login twice should return the same user."""
        resp1 = await client.post("/api/auth/login")
        resp2 = await client.post("/api/auth/login")

        assert resp1.status_code == 200
        assert resp2.status_code == 200
        assert resp1.json()["id"] == resp2.json()["id"]


# ── POST /api/auth/signup ─────────────────────────────────────────────


class TestSignup:
    """Tests for the signup endpoint."""

    async def test_signup_creates_user(self, client):
        """POST /api/auth/signup should create a new user and return 201."""
        response = await client.post(
            "/api/auth/signup",
            json={
                "display_name": "New User",
                "target_company": "Google",
                "experience_level": "beginner",
            },
        )

        assert response.status_code == 201
        data = response.json()
        assert data["email"] == TEST_USER_EMAIL
        assert "id" in data

    async def test_signup_without_optional_fields(self, client):
        """POST /api/auth/signup with no body fields should still succeed."""
        response = await client.post("/api/auth/signup")

        assert response.status_code == 201
        data = response.json()
        assert data["firebase_uid"] == TEST_USER_FIREBASE_UID

    async def test_signup_with_display_name(self, client):
        """POST /api/auth/signup with display_name should use the provided name."""
        response = await client.post(
            "/api/auth/signup",
            json={"display_name": "Custom Name"},
        )

        assert response.status_code == 201
        data = response.json()
        # The explicitly passed display_name should take precedence
        assert data["display_name"] == "Custom Name"


# ── GET /api/auth/me ──────────────────────────────────────────────────


class TestGetMe:
    """Tests for the GET /me endpoint."""

    async def test_get_me_returns_current_user(self, seeded_client):
        """GET /api/auth/me should return the authenticated user's profile."""
        response = await seeded_client.get("/api/auth/me")

        assert response.status_code == 200
        data = response.json()
        assert data["firebase_uid"] == TEST_USER_FIREBASE_UID
        assert data["email"] == TEST_USER_EMAIL

    async def test_get_me_includes_expected_fields(self, seeded_client):
        """Response should contain all the UserResponse fields."""
        response = await seeded_client.get("/api/auth/me")

        assert response.status_code == 200
        data = response.json()
        expected_fields = [
            "id",
            "firebase_uid",
            "email",
            "display_name",
            "plan",
            "created_at",
        ]
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"


# ── PATCH /api/auth/me ────────────────────────────────────────────────


class TestUpdateMe:
    """Tests for the PATCH /me endpoint."""

    async def test_update_display_name(self, seeded_client):
        """PATCH /api/auth/me should update the display_name field."""
        response = await seeded_client.patch(
            "/api/auth/me",
            json={"display_name": "Updated Name"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["display_name"] == "Updated Name"

    async def test_update_target_company(self, seeded_client):
        """PATCH /api/auth/me should update the target_company field."""
        response = await seeded_client.patch(
            "/api/auth/me",
            json={"target_company": "Amazon"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["target_company"] == "Amazon"

    async def test_update_with_empty_payload(self, seeded_client):
        """PATCH /api/auth/me with an empty body should return the user unchanged."""
        response = await seeded_client.patch(
            "/api/auth/me",
            json={},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["firebase_uid"] == TEST_USER_FIREBASE_UID

    async def test_update_experience_level_valid(self, seeded_client):
        """PATCH /api/auth/me should accept a valid experience_level."""
        response = await seeded_client.patch(
            "/api/auth/me",
            json={"experience_level": "intermediate"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["experience_level"] == "intermediate"

    async def test_update_experience_level_invalid(self, seeded_client):
        """PATCH /api/auth/me should reject an invalid experience_level."""
        response = await seeded_client.patch(
            "/api/auth/me",
            json={"experience_level": "legendary"},
        )

        assert response.status_code == 422  # Validation error


# ── Unauthenticated access ────────────────────────────────────────────


class TestUnauthenticated:
    """Tests verifying that protected endpoints reject unauthenticated requests."""

    async def test_login_without_token_returns_401(self, unauthenticated_client):
        """POST /api/auth/login without a Bearer token should return 401."""
        response = await unauthenticated_client.post("/api/auth/login")
        assert response.status_code == 401

    async def test_signup_without_token_returns_401(self, unauthenticated_client):
        """POST /api/auth/signup without a Bearer token should return 401."""
        response = await unauthenticated_client.post("/api/auth/signup")
        assert response.status_code == 401

    async def test_get_me_without_token_returns_401(self, unauthenticated_client):
        """GET /api/auth/me without a Bearer token should return 401."""
        response = await unauthenticated_client.get("/api/auth/me")
        assert response.status_code == 401

    async def test_update_me_without_token_returns_401(self, unauthenticated_client):
        """PATCH /api/auth/me without a Bearer token should return 401."""
        response = await unauthenticated_client.patch(
            "/api/auth/me",
            json={"display_name": "Hacker"},
        )
        assert response.status_code == 401

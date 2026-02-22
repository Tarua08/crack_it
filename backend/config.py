"""Application configuration loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Central configuration for the CrackIt AI backend.

    All values are read from environment variables (or a `.env` file when
    present).  Sensible defaults are provided for local development.
    """

    # ── Application ───────────────────────────────────────────────────
    APP_NAME: str = "CrackIt AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # ── Database ──────────────────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/crackit"

    # ── Redis ─────────────────────────────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379/0"

    # ── Auth / Firebase ───────────────────────────────────────────────
    FIREBASE_PROJECT_ID: str = ""
    FIREBASE_CREDENTIALS_PATH: str = ""

    # ── AI ──────────────────────────────────────────────────────────────
    # AI_PROVIDER: "gemini" (default), "anthropic", or "vertex_ai"
    # - gemini: Uses Gemini on Vertex AI (no partner model quota needed)
    # - anthropic: Direct Anthropic API (requires ANTHROPIC_API_KEY)
    # - vertex_ai: Claude via Vertex AI (requires partner model quota)
    AI_PROVIDER: str = "gemini"
    ANTHROPIC_API_KEY: str = ""
    GCP_PROJECT_ID: str = ""
    GCP_REGION: str = "us-central1"
    ANTHROPIC_MODEL: str = "claude-sonnet-4-20250514"
    GEMINI_MODEL: str = "gemini-2.0-flash"

    # ── Payments ──────────────────────────────────────────────────────
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""

    # ── Frontend ──────────────────────────────────────────────────────
    FRONTEND_URL: str = "http://localhost:5173"

    # ── CORS ──────────────────────────────────────────────────────────
    CORS_ORIGINS: str = "http://localhost:3000"

    @property
    def cors_origins_list(self) -> list[str]:
        """Return CORS_ORIGINS as a list, splitting on commas."""
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # ── Rate-limiting defaults ────────────────────────────────────────
    RATE_LIMIT_DEFAULT_MAX: int = 100
    RATE_LIMIT_DEFAULT_WINDOW: int = 60  # seconds

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
    }


@lru_cache
def get_settings() -> Settings:
    """Return a cached *Settings* instance (singleton)."""
    return Settings()

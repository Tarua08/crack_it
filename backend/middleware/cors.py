"""CORS configuration helper consumed by main.py."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings


def setup_cors(app: FastAPI) -> None:
    """Attach CORS middleware to the FastAPI application.

    Allowed origins are read from the ``CORS_ORIGINS`` setting so they can
    be configured per environment without code changes.
    """
    settings = get_settings()

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-Id"],
    )

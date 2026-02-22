"""CrackIt AI -- FastAPI application entry point."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Any, AsyncGenerator, Dict

from fastapi import FastAPI

from config import get_settings
from database import Base, async_session, engine
from middleware.cors import setup_cors
from middleware.rate_limiter import close_redis, get_redis
from routers import (
    ai_tutor,
    analytics,
    auth,
    companies,
    mock_interview,
    payments,
    problems,
    study_plans,
    submissions,
)

logger = logging.getLogger("crackit")
settings = get_settings()


# ── Lifespan ─────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan handler.

    * **Startup** -- verify the database connection and warm the Redis pool.
    * **Shutdown** -- dispose of the DB engine and close Redis gracefully.
    """
    # --- Startup ---
    logger.info("Starting CrackIt AI backend ...")

    # Verify database connectivity and create tables if needed
    try:
        # Import all models so Base.metadata knows about them
        import models  # noqa: F401

        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables verified/created.")

        # Seed data if tables are empty
        try:
            from seed.load_seed import main as run_seed
            from sqlalchemy import select, func
            from models.problem import Problem

            async with async_session() as session:
                count = await session.execute(select(func.count()).select_from(Problem))
                problem_count = count.scalar_one()
                if problem_count == 0:
                    logger.info("No problems found — running seed loader ...")
                    await session.close()
                    await run_seed()
                    logger.info("Seed data loaded successfully.")
                else:
                    logger.info("Database already has %d problems.", problem_count)
        except Exception as seed_exc:
            logger.warning("Seed loading failed (non-fatal): %s", seed_exc)

    except Exception as exc:
        logger.warning("Database setup failed: %s", exc)

    # Warm the Redis connection pool
    try:
        redis_client = await get_redis()
        await redis_client.ping()
        logger.info("Redis connection established.")
    except Exception as exc:
        logger.warning("Redis connection check failed: %s", exc)

    yield

    # --- Shutdown ---
    logger.info("Shutting down CrackIt AI backend ...")
    await close_redis()
    await engine.dispose()
    logger.info("Shutdown complete.")


# ── App factory ──────────────────────────────────────────────────────

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered coding interview preparation platform.",
    lifespan=lifespan,
)

# CORS
setup_cors(app)

# ── Routers ──────────────────────────────────────────────────────────
app.include_router(auth.router, prefix="/api")
app.include_router(problems.router, prefix="/api")
app.include_router(submissions.router, prefix="/api")
app.include_router(study_plans.router, prefix="/api")
app.include_router(ai_tutor.router, prefix="/api")
app.include_router(mock_interview.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(companies.router, prefix="/api")


# ── Root & health endpoints ──────────────────────────────────────────

@app.get("/", tags=["Root"])
async def root() -> Dict[str, Any]:
    """Root endpoint -- returns basic service metadata."""
    return {
        "message": "CrackIt AI API",
        "version": settings.APP_VERSION,
    }


@app.get("/api/health", tags=["Health"])
async def health_check() -> Dict[str, Any]:
    """Lightweight health-check used by load balancers and orchestrators."""
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }

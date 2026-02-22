"""User analytics and progress tracking routes."""

from __future__ import annotations

from typing import Any, Dict, List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from middleware.auth import get_current_user
from schemas.analytics import (
    ActivityDay,
    OverviewStats,
    RecommendedProblem,
    TopicMastery,
)
from services import analytics_service
from services.adaptive_engine import recommend_problems

router = APIRouter(prefix="/analytics", tags=["Analytics"])


# ── Overview stats ────────────────────────────────────────────────────

@router.get(
    "/overview",
    summary="Get analytics overview",
    response_model=OverviewStats,
)
async def get_overview(
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> OverviewStats:
    """Return high-level stats: problems solved, streak, accuracy, etc."""
    data = await analytics_service.get_overview_stats(db, user["id"])
    return OverviewStats(**data)


# ── Topic mastery ─────────────────────────────────────────────────────

@router.get(
    "/topic-mastery",
    summary="Get topic mastery breakdown",
    response_model=List[TopicMastery],
)
async def get_topic_mastery(
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[TopicMastery]:
    """Return per-topic mastery scores (e.g. arrays, graphs, DP)."""
    rows = await analytics_service.get_topic_mastery(db, user["id"])
    return [TopicMastery(**row) for row in rows]


# ── Activity heatmap data ────────────────────────────────────────────

@router.get(
    "/activity",
    summary="Get activity history",
    response_model=List[ActivityDay],
)
async def get_activity(
    days: int = Query(365, ge=1, le=730, description="Number of days of history"),
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[ActivityDay]:
    """Return the user's daily activity heatmap data."""
    rows = await analytics_service.get_activity_data(db, user["id"], days=days)
    return [ActivityDay(**row) for row in rows]


# ── Difficulty breakdown ─────────────────────────────────────────────

@router.get(
    "/difficulty-breakdown",
    summary="Get difficulty breakdown",
)
async def get_difficulty_breakdown(
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, int]:
    """Return easy/medium/hard solved vs total counts."""
    return await analytics_service.get_difficulty_breakdown(db, user["id"])


# ── Recommendations ──────────────────────────────────────────────────

@router.get(
    "/recommendations",
    summary="Get personalised recommendations",
    response_model=List[RecommendedProblem],
)
async def get_recommendations(
    limit: int = Query(5, ge=1, le=20, description="Max recommendations to return"),
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[RecommendedProblem]:
    """Return AI-generated recommendations for what to practice next."""
    rows = await recommend_problems(db, user["id"], limit=limit)
    return [RecommendedProblem(**row) for row in rows]

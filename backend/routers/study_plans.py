"""Study plan generation and management routes.

Endpoints
---------
- ``POST /study-plans/generate``   -- Generate a new AI study plan
- ``GET  /study-plans``            -- List the authenticated user's plans
- ``GET  /study-plans/{plan_id}``  -- Full detail of a single plan
- ``PATCH /study-plans/{plan_id}/progress`` -- Update progress / status

All routes require authentication.
"""

from __future__ import annotations

from typing import Any, Dict
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from database import get_db
from middleware.auth import get_current_user
from models.study_plan import StudyPlan
from schemas.study_plan import (
    StudyPlanGenerate,
    StudyPlanProgressUpdate,
    StudyPlanResponse,
)
from services.study_plan_ai import generate_study_plan

router = APIRouter(prefix="/study-plans", tags=["Study Plans"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _plan_to_response(plan: StudyPlan) -> Dict[str, Any]:
    """Convert a StudyPlan ORM instance to a serialisable dict."""
    return {
        "id": plan.id,
        "user_id": plan.user_id,
        "title": plan.title or "",
        "target_company_id": plan.target_company_id,
        "target_company_name": (
            plan.target_company.name if plan.target_company else None
        ),
        "total_days": plan.total_days or 0,
        "experience_level": plan.experience_level or "",
        "plan_data": plan.plan_data or {},
        "status": plan.status,
        "current_day": plan.current_day,
        "created_at": plan.created_at,
    }


def _plan_to_list_item(plan: StudyPlan) -> Dict[str, Any]:
    """Convert a StudyPlan to a lightweight list-item dict (no plan_data)."""
    return {
        "id": plan.id,
        "user_id": plan.user_id,
        "title": plan.title or "",
        "target_company_id": plan.target_company_id,
        "target_company_name": (
            plan.target_company.name if plan.target_company else None
        ),
        "total_days": plan.total_days or 0,
        "experience_level": plan.experience_level or "",
        "status": plan.status,
        "current_day": plan.current_day,
        "created_at": plan.created_at,
    }


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post(
    "/generate",
    summary="Generate an AI study plan",
    status_code=status.HTTP_201_CREATED,
)
async def generate_study_plan_endpoint(
    body: StudyPlanGenerate,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Use AI to generate a personalised study plan.

    Accepts the target company, number of available days, and experience
    level.  Returns the full study plan including the week-by-week
    schedule.
    """
    plan = await generate_study_plan(
        db=db,
        user_id=user["id"],
        target_company=body.target_company,
        days_available=body.days_available,
        experience_level=body.experience_level,
    )

    return {
        "status": "ok",
        "data": _plan_to_response(plan),
    }


@router.get("", summary="List study plans")
async def list_study_plans(
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Return all study plans owned by the authenticated user.

    Plans are returned newest-first and do *not* include the full
    ``plan_data`` to keep the response lightweight.
    """
    stmt = (
        select(StudyPlan)
        .where(StudyPlan.user_id == user["id"])
        .options(selectinload(StudyPlan.target_company))
        .order_by(StudyPlan.created_at.desc())
    )
    result = await db.execute(stmt)
    plans = result.scalars().all()

    return {
        "status": "ok",
        "data": {
            "plans": [_plan_to_list_item(p) for p in plans],
            "total": len(plans),
        },
    }


@router.get("/{plan_id}", summary="Get a study plan")
async def get_study_plan(
    plan_id: UUID,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Return full details of a single study plan, including plan_data."""
    stmt = (
        select(StudyPlan)
        .where(StudyPlan.id == plan_id, StudyPlan.user_id == user["id"])
        .options(selectinload(StudyPlan.target_company))
    )
    result = await db.execute(stmt)
    plan = result.scalar_one_or_none()

    if plan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study plan not found.",
        )

    return {
        "status": "ok",
        "data": _plan_to_response(plan),
    }


@router.patch("/{plan_id}/progress", summary="Update study plan progress")
async def update_progress(
    plan_id: UUID,
    body: StudyPlanProgressUpdate,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Update the current_day or status of a study plan.

    At least one of ``current_day`` or ``status`` must be provided.
    """
    stmt = (
        select(StudyPlan)
        .where(StudyPlan.id == plan_id, StudyPlan.user_id == user["id"])
        .options(selectinload(StudyPlan.target_company))
    )
    result = await db.execute(stmt)
    plan = result.scalar_one_or_none()

    if plan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study plan not found.",
        )

    if body.current_day is not None:
        if body.current_day > (plan.total_days or 0):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"current_day cannot exceed total_days ({plan.total_days}).",
            )
        plan.current_day = body.current_day

    if body.status is not None:
        plan.status = body.status

    await db.flush()

    return {
        "status": "ok",
        "data": _plan_to_response(plan),
    }

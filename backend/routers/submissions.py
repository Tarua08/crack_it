"""Code submission routes.

All endpoints require authentication via Firebase.
"""

from __future__ import annotations

import logging
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from middleware.auth import get_current_user
from schemas.submission import (
    SubmissionCreate,
    SubmissionListResponse,
    SubmissionResponse,
)
from services.submission_service import (
    create_submission,
    get_recent_submissions,
    get_submissions_for_problem,
)

logger = logging.getLogger("crackit.submissions")

router = APIRouter(prefix="/submissions", tags=["Submissions"])


@router.post(
    "",
    summary="Submit a solution",
    response_model=SubmissionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_submission_endpoint(
    body: SubmissionCreate,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SubmissionResponse:
    """Submit a solution for a coding problem.

    The server executes the submitted code against the problem's test cases
    and returns a verdict (accepted, wrong_answer, runtime_error, etc.).
    """
    user_id: str = user["id"]

    try:
        submission = await create_submission(db, user_id, body)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected error creating submission: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while processing your submission.",
        ) from exc

    return SubmissionResponse.model_validate(submission)


@router.get(
    "/recent",
    summary="Get recent submissions",
    response_model=SubmissionListResponse,
)
async def recent_submissions_endpoint(
    limit: int = 5,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SubmissionListResponse:
    """Return the current user's most recent submissions across all problems."""
    user_id: str = user["id"]
    submissions = await get_recent_submissions(db, user_id, limit=min(limit, 50))
    return SubmissionListResponse(
        submissions=[SubmissionResponse.model_validate(s) for s in submissions],
        total=len(submissions),
    )


@router.get(
    "/{problem_id}",
    summary="List submissions for a problem",
    response_model=SubmissionListResponse,
)
async def list_submissions_endpoint(
    problem_id: int,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SubmissionListResponse:
    """Return all submissions the current user has made for a specific problem,
    ordered by most recent first.
    """
    user_id: str = user["id"]

    submissions = await get_submissions_for_problem(db, user_id, problem_id)

    return SubmissionListResponse(
        submissions=[
            SubmissionResponse.model_validate(s) for s in submissions
        ],
        total=len(submissions),
    )

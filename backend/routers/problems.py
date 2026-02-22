"""Problem catalog routes.

Both endpoints are **public** (no authentication required).
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from schemas.problem import ProblemDetail, ProblemListResponse
from services.problem_service import get_problem_by_slug, list_problems

router = APIRouter(prefix="/problems", tags=["Problems"])


@router.get(
    "",
    summary="List problems",
    response_model=ProblemListResponse,
)
async def list_problems_endpoint(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    difficulty: Optional[str] = Query(
        None, description="Filter by difficulty (Easy, Medium, Hard)"
    ),
    topic: Optional[str] = Query(None, description="Filter by topic slug"),
    company: Optional[str] = Query(None, description="Filter by company slug"),
    search: Optional[str] = Query(None, description="Search query on title"),
    db: AsyncSession = Depends(get_db),
) -> ProblemListResponse:
    """Return a paginated, filterable list of coding problems."""
    result = await list_problems(
        db,
        page=page,
        page_size=page_size,
        difficulty=difficulty,
        topic=topic,
        company=company,
        search=search,
    )
    return ProblemListResponse(**result)


@router.get(
    "/{slug}",
    summary="Get problem by slug",
    response_model=ProblemDetail,
)
async def get_problem_endpoint(
    slug: str,
    db: AsyncSession = Depends(get_db),
) -> ProblemDetail:
    """Return the full details of a single problem identified by its URL slug."""
    problem_data = await get_problem_by_slug(db, slug)

    if problem_data is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Problem with slug '{slug}' not found.",
        )

    return ProblemDetail(**problem_data)

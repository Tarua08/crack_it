"""Company prep routes.

All endpoints are **public** (no authentication required).
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from schemas.company import (
    CompanyDetail,
    CompanyIntel,
    CompanyListResponse,
    CompanyProblemListResponse,
)
from services.company_service import (
    get_company_by_slug,
    get_company_intel,
    get_company_problems,
    list_companies,
)

router = APIRouter(prefix="/companies", tags=["Companies"])


@router.get(
    "",
    summary="List all companies",
    response_model=CompanyListResponse,
)
async def list_companies_endpoint(
    db: AsyncSession = Depends(get_db),
) -> CompanyListResponse:
    """Return all companies with their problem counts."""
    result = await list_companies(db)
    return CompanyListResponse(**result)


@router.get(
    "/{slug}",
    summary="Get company detail",
    response_model=CompanyDetail,
)
async def get_company_detail_endpoint(
    slug: str,
    db: AsyncSession = Depends(get_db),
) -> CompanyDetail:
    """Return the full details of a single company identified by its URL slug."""
    company_data = await get_company_by_slug(db, slug)

    if company_data is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Company with slug '{slug}' not found.",
        )

    return CompanyDetail(**company_data)


@router.get(
    "/{slug}/problems",
    summary="Get company problems",
    response_model=CompanyProblemListResponse,
)
async def get_company_problems_endpoint(
    slug: str,
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    difficulty: Optional[str] = Query(
        None, description="Filter by difficulty (Easy, Medium, Hard)"
    ),
    db: AsyncSession = Depends(get_db),
) -> CompanyProblemListResponse:
    """Return paginated problems for a company, optionally filtered by difficulty."""
    result = await get_company_problems(
        db,
        slug,
        page=page,
        page_size=page_size,
        difficulty=difficulty,
    )

    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Company with slug '{slug}' not found.",
        )

    return CompanyProblemListResponse(**result)


@router.get(
    "/{slug}/intel",
    summary="Get company interview intelligence",
    response_model=CompanyIntel,
)
async def get_company_intel_endpoint(
    slug: str,
    db: AsyncSession = Depends(get_db),
) -> CompanyIntel:
    """Return interview intelligence data for a company."""
    intel_data = await get_company_intel(db, slug)

    if intel_data is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Company with slug '{slug}' not found.",
        )

    return CompanyIntel(**intel_data)

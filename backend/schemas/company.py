"""Company-related Pydantic schemas for request/response validation."""

from __future__ import annotations

from typing import Any, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CompanyListItem(BaseModel):
    """Schema for a company in the listing view."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    logo_url: Optional[str] = None
    color: Optional[str] = None
    difficulty_level: Optional[str] = None
    problem_count: int = 0
    description: Optional[str] = None


class CompanyDetail(CompanyListItem):
    """Schema for the full company detail view, extending the list item."""

    interview_process: Optional[str] = None
    focus_topics: Optional[List[Any]] = Field(default_factory=list)
    tips: Optional[str] = None


class CompanyIntel(BaseModel):
    """Schema for company interview intelligence data."""

    model_config = ConfigDict(from_attributes=True)

    interview_process: Optional[str] = None
    focus_topics: Optional[List[Any]] = Field(default_factory=list)
    difficulty_level: Optional[str] = None
    tips: Optional[str] = None


class CompanyListResponse(BaseModel):
    """Response wrapper for the company list endpoint."""

    companies: List[CompanyListItem]
    total: int = Field(..., ge=0)


class CompanyProblemListItem(BaseModel):
    """Problem item as returned inside a company's problem list."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    difficulty: Optional[str] = "Medium"
    topic_name: Optional[str] = None
    acceptance_rate: Optional[float] = Field(None, ge=0.0, le=100.0)
    frequency: Optional[str] = None
    tags: List[str] = Field(default_factory=list)


class CompanyProblemListResponse(BaseModel):
    """Paginated response for a company's problems."""

    problems: List[CompanyProblemListItem]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1, le=100)
    total_pages: int = Field(..., ge=0)

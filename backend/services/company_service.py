"""Company service layer.

Handles all database queries for companies, their problems, and interview
intelligence data.  Uses async SQLAlchemy with explicit ``select()`` statements
compatible with the ``AsyncSession`` provided by ``get_db``.
"""

from __future__ import annotations

import math
from typing import Any, Dict, List, Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.company import Company
from models.problem import CompanyProblem, Problem
from models.topic import Topic


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _company_to_list_item(company: Company, problem_count: int) -> Dict[str, Any]:
    """Convert a Company ORM instance to a dict matching ``CompanyListItem``."""
    return {
        "id": company.id,
        "name": company.name,
        "slug": company.slug,
        "logo_url": company.logo_url,
        "color": company.color,
        "difficulty_level": company.difficulty_level,
        "problem_count": problem_count,
        "description": company.description,
    }


def _company_to_detail(company: Company, problem_count: int) -> Dict[str, Any]:
    """Convert a Company ORM instance to a dict matching ``CompanyDetail``."""
    base = _company_to_list_item(company, problem_count)
    base.update({
        "interview_process": company.interview_process,
        "focus_topics": company.focus_topics or [],
        "tips": company.tips,
    })
    return base


def _company_to_intel(company: Company) -> Dict[str, Any]:
    """Convert a Company ORM instance to a dict matching ``CompanyIntel``."""
    return {
        "interview_process": company.interview_process,
        "focus_topics": company.focus_topics or [],
        "difficulty_level": company.difficulty_level,
        "tips": company.tips,
    }


# ---------------------------------------------------------------------------
# Service functions
# ---------------------------------------------------------------------------

async def list_companies(db: AsyncSession) -> Dict[str, Any]:
    """Return all companies with their problem counts.

    Returns
    -------
    dict
        Keys: ``companies`` (list of dicts), ``total`` (int).
    """
    # Subquery to count problems per company
    count_subq = (
        select(
            CompanyProblem.company_id,
            func.count(CompanyProblem.id).label("problem_count"),
        )
        .group_by(CompanyProblem.company_id)
        .subquery()
    )

    stmt = (
        select(Company, func.coalesce(count_subq.c.problem_count, 0).label("problem_count"))
        .outerjoin(count_subq, Company.id == count_subq.c.company_id)
        .order_by(Company.name.asc())
    )

    result = await db.execute(stmt)
    rows = result.all()

    companies = [_company_to_list_item(row[0], row[1]) for row in rows]

    return {
        "companies": companies,
        "total": len(companies),
    }


async def get_company_by_slug(
    db: AsyncSession,
    slug: str,
) -> Optional[Dict[str, Any]]:
    """Return the full detail of a single company identified by *slug*.

    Returns ``None`` if no company with that slug exists.
    """
    # Count problems for this company
    count_subq = (
        select(
            CompanyProblem.company_id,
            func.count(CompanyProblem.id).label("problem_count"),
        )
        .group_by(CompanyProblem.company_id)
        .subquery()
    )

    stmt = (
        select(Company, func.coalesce(count_subq.c.problem_count, 0).label("problem_count"))
        .outerjoin(count_subq, Company.id == count_subq.c.company_id)
        .where(Company.slug == slug)
    )

    result = await db.execute(stmt)
    row = result.one_or_none()

    if row is None:
        return None

    return _company_to_detail(row[0], row[1])


async def get_company_problems(
    db: AsyncSession,
    slug: str,
    *,
    page: int = 1,
    page_size: int = 20,
    difficulty: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Return paginated problems for a company, optionally filtered by difficulty.

    Returns ``None`` if the company slug does not exist.

    Parameters
    ----------
    db:
        Active async database session.
    slug:
        Company URL slug.
    page:
        1-based page number.
    page_size:
        Number of items per page (max 100).
    difficulty:
        Optional difficulty filter (``Easy``, ``Medium``, ``Hard``).

    Returns
    -------
    dict or None
        Keys: ``problems``, ``total``, ``page``, ``page_size``, ``total_pages``.
    """
    # Verify the company exists
    company_stmt = select(Company).where(Company.slug == slug)
    company_result = await db.execute(company_stmt)
    company = company_result.scalar_one_or_none()

    if company is None:
        return None

    # Build query for problems associated with this company
    stmt = (
        select(Problem, CompanyProblem.frequency)
        .join(CompanyProblem, CompanyProblem.problem_id == Problem.id)
        .where(CompanyProblem.company_id == company.id)
        .options(selectinload(Problem.topic))
    )

    if difficulty:
        stmt = stmt.where(Problem.difficulty.ilike(difficulty))

    # Count total matching problems
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_result = await db.execute(count_stmt)
    total = total_result.scalar_one()

    # Pagination
    offset = (page - 1) * page_size
    stmt = stmt.order_by(Problem.id.asc()).offset(offset).limit(page_size)

    result = await db.execute(stmt)
    rows = result.all()

    problems: List[Dict[str, Any]] = []
    for row in rows:
        problem = row[0]
        frequency = row[1]

        topic_name: Optional[str] = None
        if problem.topic is not None:
            topic_name = problem.topic.name

        problems.append({
            "id": problem.id,
            "title": problem.title,
            "slug": problem.slug,
            "difficulty": problem.difficulty or "Medium",
            "topic_name": topic_name,
            "acceptance_rate": float(problem.acceptance_rate) if problem.acceptance_rate is not None else None,
            "frequency": frequency,
            "tags": problem.tags or [],
        })

    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0

    return {
        "problems": problems,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


async def get_company_intel(
    db: AsyncSession,
    slug: str,
) -> Optional[Dict[str, Any]]:
    """Return interview intelligence data for a company.

    Returns ``None`` if the company slug does not exist.
    """
    stmt = select(Company).where(Company.slug == slug)
    result = await db.execute(stmt)
    company = result.scalar_one_or_none()

    if company is None:
        return None

    return _company_to_intel(company)

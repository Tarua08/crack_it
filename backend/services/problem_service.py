"""Problem listing and detail service layer.

All database queries use async SQLAlchemy with explicit ``select()`` statements
so they work correctly with the ``AsyncSession`` provided by the ``get_db``
dependency.
"""

from __future__ import annotations

import math
from typing import Any, Dict, List, Optional

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.company import Company
from models.problem import CompanyProblem, Problem
from models.topic import Topic


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def problem_to_list_item(problem: Problem) -> Dict[str, Any]:
    """Convert a Problem ORM instance to a dict matching ``ProblemListItem``.

    Extracts:
    - ``topic_name`` from the eagerly-loaded ``topic`` relationship.
    - ``companies`` list from the eagerly-loaded ``company_problems`` -> ``company``.
    - ``tags`` from the JSONB column (defaulting to an empty list).
    """
    topic_name: Optional[str] = None
    if problem.topic is not None:
        topic_name = problem.topic.name

    companies: List[str] = []
    if problem.company_problems:
        for cp in problem.company_problems:
            if cp.company is not None:
                companies.append(cp.company.name)

    return {
        "id": problem.id,
        "title": problem.title,
        "slug": problem.slug,
        "difficulty": problem.difficulty or "Medium",
        "topic_name": topic_name,
        "acceptance_rate": float(problem.acceptance_rate) if problem.acceptance_rate is not None else None,
        "frequency_score": float(problem.frequency_score) if problem.frequency_score is not None else None,
        "is_premium": problem.is_premium,
        "tags": problem.tags or [],
        "companies": companies,
    }


def problem_to_detail(problem: Problem) -> Dict[str, Any]:
    """Convert a Problem ORM instance to a dict matching ``ProblemDetail``.

    Extends the list-item representation with the full description, hints,
    constraints, examples, starter code, solution fields, etc.
    """
    base = problem_to_list_item(problem)

    # constraints is stored as a single Text blob; split into list on newlines
    constraints_list: List[str] = []
    if problem.constraints:
        constraints_list = [
            line.strip()
            for line in problem.constraints.splitlines()
            if line.strip()
        ]

    base.update(
        {
            "description": problem.description or "",
            "hints": problem.hints or [],
            "constraints": constraints_list,
            "examples": problem.examples or [],
            "starter_code": problem.starter_code,
            "solution_code": problem.solution_code,
            "solution_explanation": problem.solution_explanation,
            "time_complexity": problem.time_complexity,
            "space_complexity": problem.space_complexity,
        }
    )
    return base


# ---------------------------------------------------------------------------
# Service functions
# ---------------------------------------------------------------------------

async def list_problems(
    db: AsyncSession,
    *,
    page: int = 1,
    page_size: int = 20,
    difficulty: Optional[str] = None,
    topic: Optional[str] = None,
    company: Optional[str] = None,
    search: Optional[str] = None,
    status: Optional[str] = None,
    user_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Return a paginated, filterable list of problems.

    Parameters
    ----------
    db:
        Active async database session.
    page:
        1-based page number.
    page_size:
        Number of items per page (max 100).
    difficulty:
        Optional difficulty filter (``Easy``, ``Medium``, ``Hard``).
    topic:
        Optional topic slug to filter by.
    company:
        Optional company slug to filter by.
    search:
        Optional search string matched against the problem title.
    status:
        Reserved for future per-user solved/unsolved filtering.
    user_id:
        Reserved for future per-user status lookups.

    Returns
    -------
    dict
        Keys: ``problems`` (list of dicts), ``total``, ``page``,
        ``page_size``, ``total_pages``.
    """
    # Base query: select problems with eager-loaded topic and company info.
    stmt = (
        select(Problem)
        .options(
            selectinload(Problem.topic),
            selectinload(Problem.company_problems).selectinload(CompanyProblem.company),
        )
    )

    # ── Filters ──────────────────────────────────────────────────────
    if difficulty:
        stmt = stmt.where(Problem.difficulty.ilike(difficulty))

    if topic:
        # Join on Topic to filter by slug
        stmt = stmt.join(Problem.topic).where(Topic.slug == topic)

    if company:
        # Join through CompanyProblem -> Company to filter by company slug
        stmt = stmt.join(Problem.company_problems).join(CompanyProblem.company).where(
            Company.slug == company
        )

    if search:
        search_pattern = f"%{search}%"
        stmt = stmt.where(
            or_(
                Problem.title.ilike(search_pattern),
                Problem.description.ilike(search_pattern),
            )
        )

    # ── Count total (before pagination) ──────────────────────────────
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_result = await db.execute(count_stmt)
    total = total_result.scalar_one()

    # ── Ordering & pagination ────────────────────────────────────────
    stmt = stmt.order_by(Problem.id.asc())
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)

    result = await db.execute(stmt)
    problems = result.scalars().unique().all()

    total_pages = max(1, math.ceil(total / page_size))

    return {
        "problems": [problem_to_list_item(p) for p in problems],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


async def get_problem_by_slug(
    db: AsyncSession,
    slug: str,
) -> Optional[Dict[str, Any]]:
    """Return the full detail of a single problem identified by *slug*.

    Returns ``None`` if no problem with that slug exists.
    """
    stmt = (
        select(Problem)
        .options(
            selectinload(Problem.topic),
            selectinload(Problem.company_problems).selectinload(CompanyProblem.company),
        )
        .where(Problem.slug == slug)
    )

    result = await db.execute(stmt)
    problem = result.scalar_one_or_none()

    if problem is None:
        return None

    return problem_to_detail(problem)

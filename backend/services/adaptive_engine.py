"""Adaptive difficulty engine -- intelligent problem recommendations.

Uses the user's mastery scores, target company, and recent activity to
surface the most impactful problems for continued growth.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Set

from sqlalchemy import and_, distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.company import Company
from models.problem import CompanyProblem, Problem
from models.submission import Submission
from models.topic import Topic
from models.user import User
from models.user_progress import UserProgress


async def recommend_problems(
    db: AsyncSession,
    user_id: str,
    limit: int = 10,
) -> List[Dict[str, Any]]:
    """Return up to *limit* adaptively-chosen problem recommendations.

    Algorithm
    ---------
    1. Load the user's mastery per topic from ``user_progress``.
    2. Identify the weakest topics (lowest mastery scores).
    3. For each weak topic choose a difficulty tier based on mastery:
       - < 30 %  --> Easy
       - 30-60 % --> Medium
       - > 60 %  --> Hard
    4. If the user has a ``target_company``, prioritise problems that are
       associated with that company via the ``company_problems`` table.
    5. Exclude problems solved in the last 7 days to keep things fresh.
    6. Return the top N results, each annotated with a human-readable
       ``reason`` string.
    """
    uid = uuid.UUID(user_id)

    # ------------------------------------------------------------------
    # Step 0 -- gather user context
    # ------------------------------------------------------------------
    user_stmt = select(User).where(User.id == uid)
    user_result = await db.execute(user_stmt)
    user_row = user_result.scalar_one_or_none()

    target_company_slug: str | None = user_row.target_company if user_row else None

    # ------------------------------------------------------------------
    # Step 1 -- mastery per topic
    # ------------------------------------------------------------------
    progress_stmt = (
        select(UserProgress)
        .where(UserProgress.user_id == uid)
        .order_by(UserProgress.mastery_score.asc())
    )
    progress_result = await db.execute(progress_stmt)
    progress_rows = progress_result.scalars().all()

    # Build topic_id -> mastery mapping
    mastery_map: Dict[int, float] = {
        p.topic_id: float(p.mastery_score) for p in progress_rows
    }

    # ------------------------------------------------------------------
    # Step 2 -- identify weakest topics
    # ------------------------------------------------------------------
    # All topics (so we can recommend even untouched ones)
    all_topics_stmt = select(Topic).order_by(Topic.order_index.asc().nullslast())
    all_topics_result = await db.execute(all_topics_stmt)
    all_topics = all_topics_result.scalars().all()

    # Sort by mastery (untouched = 0)
    topic_mastery_pairs = [
        (t, mastery_map.get(t.id, 0.0)) for t in all_topics
    ]
    topic_mastery_pairs.sort(key=lambda x: x[1])

    # ------------------------------------------------------------------
    # Step 5 -- exclude recently solved (last 7 days)
    # ------------------------------------------------------------------
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    recent_solved_stmt = (
        select(distinct(Submission.problem_id))
        .where(
            Submission.user_id == uid,
            Submission.status == "accepted",
            Submission.submitted_at >= seven_days_ago,
        )
    )
    recent_result = await db.execute(recent_solved_stmt)
    recently_solved_ids: Set[int] = {row[0] for row in recent_result.all()}

    # Also gather *all* solved IDs for secondary exclusion
    all_solved_stmt = (
        select(distinct(Submission.problem_id))
        .where(
            Submission.user_id == uid,
            Submission.status == "accepted",
        )
    )
    all_solved_result = await db.execute(all_solved_stmt)
    all_solved_ids: Set[int] = {row[0] for row in all_solved_result.all()}

    # ------------------------------------------------------------------
    # Step 4 -- company-relevant problem IDs
    # ------------------------------------------------------------------
    company_problem_ids: Set[int] = set()
    company_name: str | None = None
    if target_company_slug:
        company_stmt = (
            select(Company)
            .where(Company.slug == target_company_slug)
        )
        company_result = await db.execute(company_stmt)
        company_row = company_result.scalar_one_or_none()
        if company_row:
            company_name = company_row.name
            cp_stmt = (
                select(CompanyProblem.problem_id)
                .where(CompanyProblem.company_id == company_row.id)
            )
            cp_result = await db.execute(cp_stmt)
            company_problem_ids = {row[0] for row in cp_result.all()}

    # ------------------------------------------------------------------
    # Step 3 + 6 -- pick problems from weakest topics
    # ------------------------------------------------------------------
    recommendations: List[Dict[str, Any]] = []
    seen_ids: Set[int] = set()

    for topic, mastery in topic_mastery_pairs:
        if len(recommendations) >= limit:
            break

        # Choose difficulty tier
        if mastery < 30:
            target_difficulty = "Easy"
        elif mastery < 60:
            target_difficulty = "Medium"
        else:
            target_difficulty = "Hard"

        # Build query: unsolved problems at target difficulty in this topic
        excluded = recently_solved_ids | seen_ids
        problem_query = (
            select(Problem)
            .where(
                Problem.topic_id == topic.id,
                Problem.difficulty == target_difficulty,
            )
        )
        if excluded:
            problem_query = problem_query.where(Problem.id.notin_(excluded))

        # Prefer company-relevant problems first
        if company_problem_ids:
            # Company problems first
            company_query = problem_query.where(
                Problem.id.in_(company_problem_ids)
            ).limit(limit - len(recommendations))
            comp_result = await db.execute(company_query)
            comp_problems = comp_result.scalars().all()

            for p in comp_problems:
                if p.id not in seen_ids:
                    seen_ids.add(p.id)
                    recommendations.append({
                        "id": p.id,
                        "title": p.title,
                        "slug": p.slug,
                        "difficulty": p.difficulty or "Medium",
                        "topic_name": topic.name,
                        "reason": (
                            f"Frequently asked at {company_name} "
                            f"-- strengthen your {topic.name} skills"
                        ),
                    })
                    if len(recommendations) >= limit:
                        break

        if len(recommendations) >= limit:
            break

        # Fill remaining with non-company problems
        remaining_needed = limit - len(recommendations)
        excluded = recently_solved_ids | seen_ids
        general_query = (
            select(Problem)
            .where(
                Problem.topic_id == topic.id,
                Problem.difficulty == target_difficulty,
            )
        )
        if excluded:
            general_query = general_query.where(Problem.id.notin_(excluded))
        general_query = general_query.limit(remaining_needed)

        gen_result = await db.execute(general_query)
        gen_problems = gen_result.scalars().all()

        for p in gen_problems:
            if p.id not in seen_ids:
                seen_ids.add(p.id)
                is_company = p.id in company_problem_ids
                reason = (
                    f"Frequently asked at {company_name} -- strengthen your {topic.name} skills"
                    if is_company and company_name
                    else f"Strengthen your {topic.name} skills"
                )
                recommendations.append({
                    "id": p.id,
                    "title": p.title,
                    "slug": p.slug,
                    "difficulty": p.difficulty or "Medium",
                    "topic_name": topic.name,
                    "reason": reason,
                })
                if len(recommendations) >= limit:
                    break

    # ------------------------------------------------------------------
    # Fallback -- fill remaining slots with random unsolved problems
    # ------------------------------------------------------------------
    if len(recommendations) < limit:
        remaining = limit - len(recommendations)
        excluded = all_solved_ids | seen_ids
        fallback_stmt = select(Problem)
        if excluded:
            fallback_stmt = fallback_stmt.where(Problem.id.notin_(excluded))
        fallback_stmt = fallback_stmt.order_by(func.random()).limit(remaining)

        fallback_result = await db.execute(fallback_stmt)
        fallback_problems = fallback_result.scalars().all()

        for p in fallback_problems:
            topic_name = None
            if p.topic_id:
                t_stmt = select(Topic.name).where(Topic.id == p.topic_id)
                t_result = await db.execute(t_stmt)
                topic_name = t_result.scalar_one_or_none()

            recommendations.append({
                "id": p.id,
                "title": p.title,
                "slug": p.slug,
                "difficulty": p.difficulty or "Medium",
                "topic_name": topic_name,
                "reason": "Broaden your problem-solving skills",
            })

    return recommendations[:limit]

"""Analytics service -- dashboard stats, topic mastery, activity, and recommendations.

Provides the core analytics queries for the user dashboard. All functions
accept an async database session and a user_id string (UUID), returning
plain dicts / lists that map directly to the Pydantic response schemas.
"""

from __future__ import annotations

import uuid
from datetime import date, timedelta
from typing import Any, Dict, List

from sqlalchemy import Select, and_, case, distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.daily_activity import DailyActivity
from models.problem import Problem
from models.submission import Submission
from models.topic import Topic
from models.user import User
from models.user_progress import UserProgress


# ---------------------------------------------------------------------------
# 1. Overview stats
# ---------------------------------------------------------------------------

async def get_overview_stats(
    db: AsyncSession,
    user_id: str,
) -> Dict[str, Any]:
    """Return high-level dashboard statistics for a user.

    Metrics returned:
    - problems_solved: distinct problems with at least one accepted submission
    - problems_attempted: distinct problems with any submission
    - current_streak / longest_streak: from the users table
    - accuracy_pct: (accepted submissions / total submissions) * 100
    """
    uid = uuid.UUID(user_id)

    # ── Distinct solved & attempted ───────────────────────────────────
    solved_stmt = (
        select(func.count(distinct(Submission.problem_id)))
        .where(
            Submission.user_id == uid,
            Submission.status == "accepted",
        )
    )
    attempted_stmt = (
        select(func.count(distinct(Submission.problem_id)))
        .where(Submission.user_id == uid)
    )

    # ── Accuracy ──────────────────────────────────────────────────────
    total_subs_stmt = (
        select(func.count(Submission.id)).where(Submission.user_id == uid)
    )
    accepted_subs_stmt = (
        select(func.count(Submission.id)).where(
            Submission.user_id == uid,
            Submission.status == "accepted",
        )
    )

    # ── User row for streak info ──────────────────────────────────────
    user_stmt = select(User).where(User.id == uid)

    solved_result = await db.execute(solved_stmt)
    attempted_result = await db.execute(attempted_stmt)
    total_result = await db.execute(total_subs_stmt)
    accepted_result = await db.execute(accepted_subs_stmt)
    user_result = await db.execute(user_stmt)

    problems_solved = solved_result.scalar() or 0
    problems_attempted = attempted_result.scalar() or 0
    total_subs = total_result.scalar() or 0
    accepted_subs = accepted_result.scalar() or 0
    user_row = user_result.scalar_one_or_none()

    accuracy_pct = round((accepted_subs / total_subs * 100), 1) if total_subs > 0 else 0.0
    current_streak = user_row.streak_count if user_row else 0
    longest_streak = user_row.longest_streak if user_row else 0

    return {
        "problems_solved": problems_solved,
        "problems_attempted": problems_attempted,
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "accuracy_pct": accuracy_pct,
        "global_rank": None,
    }


# ---------------------------------------------------------------------------
# 2. Topic mastery
# ---------------------------------------------------------------------------

async def get_topic_mastery(
    db: AsyncSession,
    user_id: str,
) -> List[Dict[str, Any]]:
    """Return per-topic mastery data for the radar chart.

    Joins ``user_progress`` with ``topics`` and counts total problems per
    topic from the ``problems`` table.
    """
    uid = uuid.UUID(user_id)

    # Sub-query: total problems per topic
    problems_per_topic = (
        select(
            Problem.topic_id,
            func.count(Problem.id).label("problems_total"),
        )
        .where(Problem.topic_id.isnot(None))
        .group_by(Problem.topic_id)
        .subquery()
    )

    stmt = (
        select(
            Topic.name.label("topic_name"),
            Topic.slug.label("topic_slug"),
            func.coalesce(UserProgress.mastery_score, 0).label("mastery_score"),
            func.coalesce(UserProgress.problems_solved, 0).label("problems_solved"),
            func.coalesce(problems_per_topic.c.problems_total, 0).label("problems_total"),
        )
        .select_from(Topic)
        .outerjoin(
            UserProgress,
            and_(
                UserProgress.topic_id == Topic.id,
                UserProgress.user_id == uid,
            ),
        )
        .outerjoin(
            problems_per_topic,
            problems_per_topic.c.topic_id == Topic.id,
        )
        .order_by(Topic.order_index.asc().nullslast(), Topic.name.asc())
    )

    result = await db.execute(stmt)
    rows = result.all()

    return [
        {
            "topic_name": row.topic_name,
            "topic_slug": row.topic_slug,
            "mastery_score": float(row.mastery_score),
            "problems_solved": row.problems_solved,
            "problems_total": row.problems_total,
        }
        for row in rows
    ]


# ---------------------------------------------------------------------------
# 3. Activity data (heatmap)
# ---------------------------------------------------------------------------

async def get_activity_data(
    db: AsyncSession,
    user_id: str,
    days: int = 365,
) -> List[Dict[str, Any]]:
    """Return daily activity for the last *days* days, filling missing days
    with zeros so the heatmap renders a complete grid.
    """
    uid = uuid.UUID(user_id)
    today = date.today()
    start_date = today - timedelta(days=days - 1)

    stmt = (
        select(DailyActivity)
        .where(
            DailyActivity.user_id == uid,
            DailyActivity.date >= start_date,
            DailyActivity.date <= today,
        )
        .order_by(DailyActivity.date.asc())
    )

    result = await db.execute(stmt)
    rows = result.scalars().all()

    # Build a lookup by date
    activity_map: Dict[date, DailyActivity] = {row.date: row for row in rows}

    # Fill in every day in the range
    filled: List[Dict[str, Any]] = []
    current = start_date
    while current <= today:
        if current in activity_map:
            act = activity_map[current]
            filled.append({
                "date": current.isoformat(),
                "problems_solved": act.problems_solved,
                "time_spent_seconds": act.time_spent_seconds,
                "xp_earned": act.xp_earned,
            })
        else:
            filled.append({
                "date": current.isoformat(),
                "problems_solved": 0,
                "time_spent_seconds": 0,
                "xp_earned": 0,
            })
        current += timedelta(days=1)

    return filled


# ---------------------------------------------------------------------------
# 4. Difficulty breakdown
# ---------------------------------------------------------------------------

async def get_difficulty_breakdown(
    db: AsyncSession,
    user_id: str,
) -> Dict[str, int]:
    """Count accepted submissions grouped by problem difficulty.

    Returns a dict with keys: easy_solved, medium_solved, hard_solved,
    easy_total, medium_total, hard_total.
    """
    uid = uuid.UUID(user_id)

    # ── Solved per difficulty ─────────────────────────────────────────
    solved_stmt = (
        select(
            Problem.difficulty,
            func.count(distinct(Submission.problem_id)).label("cnt"),
        )
        .join(Submission, Submission.problem_id == Problem.id)
        .where(
            Submission.user_id == uid,
            Submission.status == "accepted",
        )
        .group_by(Problem.difficulty)
    )

    # ── Total problems per difficulty ─────────────────────────────────
    total_stmt = (
        select(
            Problem.difficulty,
            func.count(Problem.id).label("cnt"),
        )
        .group_by(Problem.difficulty)
    )

    solved_result = await db.execute(solved_stmt)
    total_result = await db.execute(total_stmt)

    solved_map = {row.difficulty: row.cnt for row in solved_result.all()}
    total_map = {row.difficulty: row.cnt for row in total_result.all()}

    return {
        "easy_solved": solved_map.get("Easy", 0),
        "medium_solved": solved_map.get("Medium", 0),
        "hard_solved": solved_map.get("Hard", 0),
        "easy_total": total_map.get("Easy", 0),
        "medium_total": total_map.get("Medium", 0),
        "hard_total": total_map.get("Hard", 0),
    }


# ---------------------------------------------------------------------------
# 5. Simple recommendations
# ---------------------------------------------------------------------------

async def get_recommendations(
    db: AsyncSession,
    user_id: str,
    limit: int = 5,
) -> List[Dict[str, Any]]:
    """Return recommended problems based on lowest-mastery topics.

    Strategy:
    1. Find topics where the user has the lowest mastery scores.
    2. Pick unsolved problems from those topics at an appropriate difficulty.
    3. Return up to *limit* recommendations.
    """
    uid = uuid.UUID(user_id)

    # ── Get user progress sorted by weakest topics ────────────────────
    progress_stmt = (
        select(UserProgress)
        .where(UserProgress.user_id == uid)
        .order_by(UserProgress.mastery_score.asc())
    )
    progress_result = await db.execute(progress_stmt)
    progress_rows = progress_result.scalars().all()

    # ── IDs of problems already solved ────────────────────────────────
    solved_ids_stmt = (
        select(distinct(Submission.problem_id))
        .where(
            Submission.user_id == uid,
            Submission.status == "accepted",
        )
    )
    solved_result = await db.execute(solved_ids_stmt)
    solved_ids = {row[0] for row in solved_result.all()}

    recommendations: List[Dict[str, Any]] = []

    if progress_rows:
        # Walk through weakest topics first
        for progress in progress_rows:
            if len(recommendations) >= limit:
                break

            mastery = float(progress.mastery_score)
            if mastery < 30:
                target_difficulty = "Easy"
            elif mastery < 60:
                target_difficulty = "Medium"
            else:
                target_difficulty = "Hard"

            # Fetch topic for the name
            topic_stmt = select(Topic).where(Topic.id == progress.topic_id)
            topic_result = await db.execute(topic_stmt)
            topic = topic_result.scalar_one_or_none()
            topic_name = topic.name if topic else "General"

            # Find unsolved problems in this topic at the target difficulty
            problem_stmt = (
                select(Problem)
                .where(
                    Problem.topic_id == progress.topic_id,
                    Problem.difficulty == target_difficulty,
                    Problem.id.notin_(solved_ids) if solved_ids else True,
                )
                .limit(limit - len(recommendations))
            )
            prob_result = await db.execute(problem_stmt)
            problems = prob_result.scalars().all()

            for p in problems:
                recommendations.append({
                    "id": p.id,
                    "title": p.title,
                    "slug": p.slug,
                    "difficulty": p.difficulty or "Medium",
                    "topic_name": topic_name,
                    "reason": f"Strengthen your {topic_name} skills",
                })

    # If we still need more, pick random unsolved problems
    if len(recommendations) < limit:
        remaining = limit - len(recommendations)
        already_recommended_ids = {r["id"] for r in recommendations}
        excluded = solved_ids | already_recommended_ids

        fallback_stmt = (
            select(Problem)
            .outerjoin(Topic, Problem.topic_id == Topic.id)
            .where(
                Problem.id.notin_(excluded) if excluded else True,
            )
            .order_by(func.random())
            .limit(remaining)
        )
        fallback_result = await db.execute(fallback_stmt)
        fallback_problems = fallback_result.scalars().all()

        for p in fallback_problems:
            # Load the topic name if available
            t_name = None
            if p.topic_id:
                t_stmt = select(Topic.name).where(Topic.id == p.topic_id)
                t_result = await db.execute(t_stmt)
                t_name = t_result.scalar_one_or_none()

            recommendations.append({
                "id": p.id,
                "title": p.title,
                "slug": p.slug,
                "difficulty": p.difficulty or "Medium",
                "topic_name": t_name,
                "reason": "Expand your problem-solving repertoire",
            })

    return recommendations[:limit]

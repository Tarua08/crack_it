"""AI-powered study plan generation service.

Generates a structured, personalised study plan algorithmically based on
the user's target company, experience level, available days, and current
topic mastery.  No external AI API calls are made -- the plan is built
using a deterministic algorithm that prioritises weak topics, company-
relevant problems, and a gradually ramping difficulty curve.
"""

from __future__ import annotations

import math
import uuid
from datetime import date, timedelta
from decimal import Decimal
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.company import Company
from models.problem import CompanyProblem, Problem
from models.study_plan import StudyPlan
from models.topic import Topic
from models.user_progress import UserProgress


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

# Default topic ordering when no company-specific topics exist
_DEFAULT_TOPIC_ORDER = [
    "Arrays & Hashing",
    "Two Pointers",
    "Sliding Window",
    "Stack",
    "Binary Search",
    "Linked List",
    "Trees",
    "Tries",
    "Heap / Priority Queue",
    "Backtracking",
    "Graphs",
    "Dynamic Programming",
    "Greedy",
    "Intervals",
    "Math & Geometry",
    "Bit Manipulation",
]

# How many problems per day by experience level
_PROBLEMS_PER_DAY = {
    "beginner": 3,
    "intermediate": 4,
    "advanced": 5,
    "expert": 5,
}

# Difficulty distribution shifts based on experience + week progression
_DIFFICULTY_WEIGHTS = {
    "beginner": {"Easy": 0.6, "Medium": 0.35, "Hard": 0.05},
    "intermediate": {"Easy": 0.3, "Medium": 0.55, "Hard": 0.15},
    "advanced": {"Easy": 0.1, "Medium": 0.5, "Hard": 0.4},
    "expert": {"Easy": 0.05, "Medium": 0.35, "Hard": 0.6},
}


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _pick_difficulty(
    experience_level: str,
    week_number: int,
    total_weeks: int,
) -> str:
    """Choose a difficulty level factoring in experience and week progression.

    As weeks progress, difficulty ramps up (Easy -> Medium -> Hard).
    """
    base = _DIFFICULTY_WEIGHTS.get(experience_level, _DIFFICULTY_WEIGHTS["intermediate"])
    # Progression factor: 0.0 at start, 1.0 at end
    progress = min(week_number / max(total_weeks, 1), 1.0)

    # Shift weights toward harder problems as weeks increase
    easy_w = max(base["Easy"] - progress * 0.3, 0.0)
    hard_w = min(base["Hard"] + progress * 0.25, 0.8)
    medium_w = max(1.0 - easy_w - hard_w, 0.0)

    # Deterministic pick based on a simple hash of the inputs
    import hashlib
    seed = int(
        hashlib.md5(
            f"{experience_level}:{week_number}:{total_weeks}".encode()
        ).hexdigest()[:8],
        16,
    )
    r = (seed % 100) / 100.0

    if r < easy_w:
        return "Easy"
    elif r < easy_w + medium_w:
        return "Medium"
    return "Hard"


def _assign_problems_for_day(
    available_problems: List[Dict[str, Any]],
    topic_name: str,
    difficulty_target: str,
    count: int,
    used_problem_ids: set,
) -> List[Dict[str, Any]]:
    """Select up to *count* problems for a given day.

    Prioritises problems matching the target topic and difficulty, then falls
    back to related-topic problems.  Avoids duplicates across the entire plan.
    """
    selected: List[Dict[str, Any]] = []

    # Bucket 1: exact topic + exact difficulty match
    # Bucket 2: exact topic, any difficulty
    # Bucket 3: any topic, exact difficulty
    # Bucket 4: any remaining
    buckets: List[List[Dict[str, Any]]] = [[], [], [], []]

    topic_lower = topic_name.lower()
    for p in available_problems:
        if p["id"] in used_problem_ids:
            continue
        matches_topic = p.get("topic_name", "").lower() == topic_lower
        matches_diff = p.get("difficulty", "Medium") == difficulty_target

        if matches_topic and matches_diff:
            buckets[0].append(p)
        elif matches_topic:
            buckets[1].append(p)
        elif matches_diff:
            buckets[2].append(p)
        else:
            buckets[3].append(p)

    for bucket in buckets:
        for p in bucket:
            if len(selected) >= count:
                break
            selected.append(p)
            used_problem_ids.add(p["id"])
        if len(selected) >= count:
            break

    return selected


def _build_plan_data(
    topics: List[str],
    topic_mastery: Dict[str, float],
    problems: List[Dict[str, Any]],
    days_available: int,
    experience_level: str,
    start_date: date,
) -> Dict[str, Any]:
    """Build the complete plan_data JSONB structure."""
    total_weeks = math.ceil(days_available / 7)
    problems_per_day = _PROBLEMS_PER_DAY.get(experience_level, 4)
    used_ids: set = set()

    # Sort topics by mastery (weakest first) so weak areas get early attention
    sorted_topics = sorted(
        topics,
        key=lambda t: topic_mastery.get(t, 0.0),
    )

    # Generate a topic schedule: cycle through sorted topics across weeks
    # Each week gets a primary theme from the topic list
    week_topics: List[str] = []
    for i in range(total_weeks):
        week_topics.append(sorted_topics[i % len(sorted_topics)])

    weeks: List[Dict[str, Any]] = []
    day_counter = 0

    for week_idx in range(total_weeks):
        week_theme = week_topics[week_idx]
        week_days: List[Dict[str, Any]] = []

        days_in_week = min(7, days_available - day_counter)

        for day_in_week in range(days_in_week):
            day_counter += 1
            day_date = start_date + timedelta(days=day_counter - 1)

            is_review = (day_counter % 5 == 0)
            is_mock = (day_counter % 5 == 0) and (day_counter % 10 == 0)

            if is_review:
                # Review days: mix problems from previous topics
                day_topic = "Review"
                # Pick from varied topics for review
                review_topic = sorted_topics[
                    (day_counter // 5) % len(sorted_topics)
                ]
                difficulty = _pick_difficulty(
                    experience_level, week_idx + 1, total_weeks
                )
                day_problems = _assign_problems_for_day(
                    problems, review_topic, difficulty, problems_per_day,
                    used_ids,
                )
            else:
                day_topic = week_theme
                difficulty = _pick_difficulty(
                    experience_level, week_idx + 1, total_weeks
                )
                day_problems = _assign_problems_for_day(
                    problems, week_theme, difficulty, problems_per_day,
                    used_ids,
                )

            week_days.append({
                "day_number": day_counter,
                "date": day_date.isoformat(),
                "topic": day_topic,
                "problems": [
                    {
                        "id": p["id"],
                        "title": p["title"],
                        "slug": p["slug"],
                        "difficulty": p.get("difficulty", "Medium"),
                    }
                    for p in day_problems
                ],
                "is_review_day": is_review and not is_mock,
                "is_mock_day": is_mock,
            })

        weeks.append({
            "week_number": week_idx + 1,
            "theme": f"Week {week_idx + 1}: {week_theme}",
            "days": week_days,
        })

    return {"weeks": weeks}


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

async def generate_study_plan(
    db: AsyncSession,
    user_id: str,
    target_company: str,
    days_available: int,
    experience_level: str,
) -> StudyPlan:
    """Generate a personalised study plan and persist it.

    Parameters
    ----------
    db:
        Active async database session.
    user_id:
        UUID string of the authenticated user.
    target_company:
        Company name or slug to target.
    days_available:
        Number of days the plan should span (1-365).
    experience_level:
        One of ``beginner``, ``intermediate``, ``advanced``, ``expert``.

    Returns
    -------
    StudyPlan
        The newly created ORM instance (flushed, with id assigned).
    """
    user_uuid = uuid.UUID(user_id)

    # ── 1. Resolve company ────────────────────────────────────────────
    company_stmt = select(Company).where(
        (Company.slug == target_company.lower().replace(" ", "-"))
        | (Company.name.ilike(target_company))
    )
    result = await db.execute(company_stmt)
    company = result.scalar_one_or_none()

    company_id: Optional[int] = None
    focus_topics: List[str] = list(_DEFAULT_TOPIC_ORDER)

    if company is not None:
        company_id = company.id
        if company.focus_topics:
            # focus_topics is a JSONB list of topic name strings
            focus_topics = list(company.focus_topics)

    # ── 2. Ensure we have topics even if company focus_topics is empty ─
    if not focus_topics:
        focus_topics = list(_DEFAULT_TOPIC_ORDER)

    # ── 3. Load user mastery per topic ─────────────────────────────────
    mastery_stmt = (
        select(UserProgress, Topic.name)
        .join(Topic, UserProgress.topic_id == Topic.id)
        .where(UserProgress.user_id == user_uuid)
    )
    mastery_result = await db.execute(mastery_stmt)
    mastery_rows = mastery_result.all()

    topic_mastery: Dict[str, float] = {}
    for row in mastery_rows:
        progress: UserProgress = row[0]
        topic_name: str = row[1]
        topic_mastery[topic_name] = float(
            progress.mastery_score if progress.mastery_score else Decimal("0")
        )

    # ── 4. Load available problems ─────────────────────────────────────
    # Prefer company-specific problems, but also include general problems
    problems: List[Dict[str, Any]] = []

    if company_id is not None:
        # Get company-tagged problems
        cp_stmt = (
            select(Problem)
            .join(CompanyProblem, CompanyProblem.problem_id == Problem.id)
            .where(CompanyProblem.company_id == company_id)
            .options(selectinload(Problem.topic))
        )
        cp_result = await db.execute(cp_stmt)
        for problem in cp_result.scalars().all():
            problems.append({
                "id": problem.id,
                "title": problem.title,
                "slug": problem.slug,
                "difficulty": problem.difficulty or "Medium",
                "topic_name": problem.topic.name if problem.topic else "",
                "is_company": True,
            })

    # Also grab general problems to fill the pool
    gen_stmt = (
        select(Problem)
        .options(selectinload(Problem.topic))
        .order_by(Problem.frequency_score.desc(), Problem.id.asc())
        .limit(500)
    )
    gen_result = await db.execute(gen_stmt)
    existing_ids = {p["id"] for p in problems}
    for problem in gen_result.scalars().all():
        if problem.id not in existing_ids:
            problems.append({
                "id": problem.id,
                "title": problem.title,
                "slug": problem.slug,
                "difficulty": problem.difficulty or "Medium",
                "topic_name": problem.topic.name if problem.topic else "",
                "is_company": False,
            })

    # ── 5. Build structured plan ───────────────────────────────────────
    start_date = date.today() + timedelta(days=1)  # Plan starts tomorrow
    plan_data = _build_plan_data(
        topics=focus_topics,
        topic_mastery=topic_mastery,
        problems=problems,
        days_available=days_available,
        experience_level=experience_level,
        start_date=start_date,
    )

    # ── 6. Determine title ─────────────────────────────────────────────
    company_label = company.name if company else target_company.title()
    total_weeks = math.ceil(days_available / 7)
    title = f"{company_label} - {total_weeks} Week Study Plan"

    # ── 7. Persist the plan ────────────────────────────────────────────
    study_plan = StudyPlan(
        user_id=user_uuid,
        title=title,
        target_company_id=company_id,
        total_days=days_available,
        experience_level=experience_level,
        plan_data=plan_data,
        status="active",
        current_day=1,
    )
    db.add(study_plan)
    await db.flush()

    return study_plan

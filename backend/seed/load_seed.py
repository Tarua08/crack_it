"""Seed loader for CrackIt AI.

Reads topics.json, companies.json, and problems.json from the seed/
directory and upserts them into the database, skipping any rows whose
slug already exists.

Usage:
    python -m seed.load_seed
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

# ---------------------------------------------------------------------------
# Ensure the backend package root is importable when running with -m
# ---------------------------------------------------------------------------
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import async_session  # noqa: E402
from models.topic import Topic  # noqa: E402
from models.company import Company  # noqa: E402
from models.problem import CompanyProblem, Problem  # noqa: E402

SEED_DIR = Path(__file__).resolve().parent


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _load_json(filename: str) -> list[dict]:
    """Load a JSON file from the seed directory."""
    path = SEED_DIR / filename
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


async def _existing_slugs(session: AsyncSession, model) -> set[str]:
    """Return a set of slugs that already exist for the given model."""
    result = await session.execute(select(model.slug))
    return {row[0] for row in result.all()}


# ---------------------------------------------------------------------------
# Seed loaders
# ---------------------------------------------------------------------------

async def seed_topics(session: AsyncSession) -> dict[str, int]:
    """Insert topics and return a slug -> id mapping."""
    print("\n--- Seeding topics ---")
    data = _load_json("topics.json")
    existing = await _existing_slugs(session, Topic)

    inserted = 0
    skipped = 0
    for item in data:
        if item["slug"] in existing:
            skipped += 1
            continue
        topic = Topic(
            name=item["name"],
            slug=item["slug"],
            icon=item.get("icon"),
            color=item.get("color"),
            description=item.get("description"),
            order_index=item.get("order_index"),
        )
        session.add(topic)
        inserted += 1

    await session.flush()
    print(f"  Inserted: {inserted}  |  Skipped (already exist): {skipped}")

    # Build slug -> id map
    result = await session.execute(select(Topic.slug, Topic.id))
    return {row[0]: row[1] for row in result.all()}


async def seed_companies(session: AsyncSession) -> dict[str, int]:
    """Insert companies and return a slug -> id mapping."""
    print("\n--- Seeding companies ---")
    data = _load_json("companies.json")
    existing = await _existing_slugs(session, Company)

    inserted = 0
    skipped = 0
    for item in data:
        if item["slug"] in existing:
            skipped += 1
            continue
        company = Company(
            name=item["name"],
            slug=item["slug"],
            logo_url=item.get("logo_url"),
            color=item.get("color"),
            description=item.get("description"),
            interview_process=item.get("interview_process"),
            focus_topics=item.get("focus_topics"),
            difficulty_level=item.get("difficulty_level"),
            tips=json.dumps(item["tips"]) if item.get("tips") else None,
        )
        session.add(company)
        inserted += 1

    await session.flush()
    print(f"  Inserted: {inserted}  |  Skipped (already exist): {skipped}")

    # Build slug -> id map
    result = await session.execute(select(Company.slug, Company.id))
    return {row[0]: row[1] for row in result.all()}


async def seed_problems(
    session: AsyncSession,
    topic_map: dict[str, int],
    company_map: dict[str, int],
) -> None:
    """Insert problems and create company-problem associations."""
    print("\n--- Seeding problems ---")
    data = _load_json("problems.json")
    existing = await _existing_slugs(session, Problem)

    inserted = 0
    skipped = 0
    associations_created = 0

    for item in data:
        if item["slug"] in existing:
            skipped += 1
            continue

        topic_id = topic_map.get(item.get("topic_slug"))
        if not topic_id:
            print(f"  WARNING: Unknown topic slug '{item.get('topic_slug')}' "
                  f"for problem '{item['title']}'. Skipping.")
            skipped += 1
            continue

        problem = Problem(
            title=item["title"],
            slug=item["slug"],
            description=item.get("description"),
            difficulty=item.get("difficulty"),
            topic_id=topic_id,
            hints=item.get("hints"),
            constraints=json.dumps(item["constraints"]) if item.get("constraints") else None,
            examples=item.get("examples"),
            starter_code=item.get("starter_code"),
            solution_code=item.get("solution_code"),
            solution_explanation=item.get("solution_explanation"),
            time_complexity=item.get("time_complexity"),
            space_complexity=item.get("space_complexity"),
            tags=item.get("tags"),
            is_premium=item.get("is_premium", False),
        )
        session.add(problem)
        await session.flush()  # flush to get problem.id

        # Create company-problem associations
        for company_slug in item.get("companies", []):
            company_id = company_map.get(company_slug)
            if not company_id:
                print(f"  WARNING: Unknown company slug '{company_slug}' "
                      f"for problem '{item['title']}'.")
                continue

            # Check for existing association
            existing_assoc = await session.execute(
                select(CompanyProblem).where(
                    CompanyProblem.company_id == company_id,
                    CompanyProblem.problem_id == problem.id,
                )
            )
            if existing_assoc.scalar_one_or_none() is None:
                assoc = CompanyProblem(
                    company_id=company_id,
                    problem_id=problem.id,
                    frequency="Medium",
                )
                session.add(assoc)
                associations_created += 1

        inserted += 1

    print(f"  Inserted: {inserted}  |  Skipped (already exist): {skipped}")
    print(f"  Company-problem associations created: {associations_created}")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

async def main() -> None:
    """Run the full seed process."""
    print("=" * 60)
    print("  CrackIt AI  --  Seed Data Loader")
    print("=" * 60)

    async with async_session() as session:
        try:
            topic_map = await seed_topics(session)
            company_map = await seed_companies(session)
            await seed_problems(session, topic_map, company_map)

            await session.commit()
            print("\n" + "=" * 60)
            print("  Seed data loaded successfully!")
            print("=" * 60)

        except Exception as e:
            await session.rollback()
            print(f"\n  ERROR: {e}")
            raise
        finally:
            await session.close()


if __name__ == "__main__":
    asyncio.run(main())

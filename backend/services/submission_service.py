"""Submission service -- create and query code submissions.

Handles creating submission records, running code through the executor,
and persisting results.
"""

from __future__ import annotations

import uuid
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.problem import Problem
from models.submission import Submission
from schemas.submission import SubmissionCreate
from services.code_executor import execute_code


async def create_submission(
    db: AsyncSession,
    user_id: str,
    data: SubmissionCreate,
) -> Submission:
    """Create a new submission, execute the code, and persist the result.

    Parameters
    ----------
    db:
        Active async database session (caller manages commit via ``get_db``).
    user_id:
        UUID string of the authenticated user.
    data:
        Validated ``SubmissionCreate`` payload with ``problem_id``,
        ``language``, ``code``, and optional ``time_spent_seconds``.

    Returns
    -------
    Submission
        The persisted ORM instance with execution results populated.

    Raises
    ------
    ValueError
        If the referenced problem does not exist.
    """
    # ── Verify the problem exists and fetch its test cases ───────────
    stmt = select(Problem).where(Problem.id == data.problem_id)
    result = await db.execute(stmt)
    problem = result.scalar_one_or_none()

    if problem is None:
        raise ValueError(f"Problem with id {data.problem_id} does not exist.")

    # Extract test cases from the problem's examples / solution data.
    # The test cases are expected to live in the JSONB ``examples`` column
    # with keys ``input`` and ``expected``.
    test_cases = _extract_test_cases(problem)

    # ── Execute the code ─────────────────────────────────────────────
    exec_result = execute_code(
        language=data.language,
        code=data.code,
        test_cases=test_cases,
        timeout=10,
    )

    # ── Create the submission record ─────────────────────────────────
    submission = Submission(
        user_id=uuid.UUID(user_id),
        problem_id=data.problem_id,
        language=data.language,
        code=data.code,
        status=exec_result["status"],
        runtime_ms=exec_result.get("runtime_ms"),
        test_cases_passed=exec_result.get("test_cases_passed", 0),
        test_cases_total=exec_result.get("test_cases_total", 0),
        time_spent_seconds=data.time_spent_seconds,
    )

    db.add(submission)
    await db.flush()
    await db.refresh(submission)

    return submission


async def get_recent_submissions(
    db: AsyncSession,
    user_id: str,
    limit: int = 5,
) -> List[Submission]:
    """Return the most recent submissions by *user_id* across all problems."""
    stmt = (
        select(Submission)
        .where(Submission.user_id == uuid.UUID(user_id))
        .order_by(Submission.submitted_at.desc())
        .limit(limit)
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_submissions_for_problem(
    db: AsyncSession,
    user_id: str,
    problem_id: int,
) -> List[Submission]:
    """Return all submissions by *user_id* for *problem_id*, newest first.

    Parameters
    ----------
    db:
        Active async database session.
    user_id:
        UUID string of the authenticated user.
    problem_id:
        Primary key of the problem to look up submissions for.

    Returns
    -------
    list[Submission]
        Ordered by ``submitted_at`` descending.
    """
    stmt = (
        select(Submission)
        .where(
            Submission.user_id == uuid.UUID(user_id),
            Submission.problem_id == problem_id,
        )
        .order_by(Submission.submitted_at.desc())
    )

    result = await db.execute(stmt)
    return list(result.scalars().all())


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _extract_test_cases(problem: Problem) -> List[Dict[str, Any]]:
    """Pull test-case data from the problem's ``examples`` JSONB field.

    Supports two shapes:
    1. Each example has ``input`` and ``expected`` keys directly.
    2. Each example has ``input`` and ``output`` keys (common in LeetCode-style
       problems); ``output`` is mapped to ``expected``.

    Returns an empty list if no usable test cases are found.
    """
    if not problem.examples:
        return []

    test_cases: List[Dict[str, Any]] = []

    for example in problem.examples:
        if not isinstance(example, dict):
            continue

        inp = example.get("input")
        expected = example.get("expected", example.get("output"))

        if inp is not None and expected is not None:
            test_cases.append({"input": inp, "expected": expected})

    return test_cases

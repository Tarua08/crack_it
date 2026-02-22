"""Mock interview session routes.

Endpoints:
  POST /mock/start          -- Start a new mock interview
  POST /mock/{id}/message   -- Send a message during the interview
  POST /mock/{id}/submit    -- Submit code for execution + AI review
  POST /mock/{id}/end       -- End the interview and get feedback

All endpoints require authentication.
"""

from __future__ import annotations

from typing import Any, Dict

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from middleware.auth import get_current_user
from services.mock_interview_ai import (
    end_interview as ai_end_interview,
    process_message as ai_process_message,
    start_interview as ai_start_interview,
    submit_code as ai_submit_code,
)

router = APIRouter(prefix="/mock", tags=["Mock Interviews"])


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------

class StartInterviewRequest(BaseModel):
    """Request body for starting a mock interview."""
    company_style: str = Field(
        default="General",
        description="Interview style (e.g. Google, Amazon, Meta, General)",
    )
    difficulty: str = Field(
        default="Medium",
        description="Problem difficulty (Easy, Medium, Hard)",
    )
    topic: str = Field(
        default="Arrays",
        description="Problem topic / category",
    )


class SendMessageRequest(BaseModel):
    """Request body for sending a message during the interview."""
    message: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        description="The user's message to the interviewer",
    )


class SubmitCodeRequest(BaseModel):
    """Request body for submitting code during the interview."""
    code: str = Field(
        ...,
        min_length=1,
        max_length=50000,
        description="The user's code submission",
    )
    language: str = Field(
        default="python",
        description="Programming language of the submission",
    )


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("/start", summary="Start a mock interview")
async def start_interview(
    body: StartInterviewRequest,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Begin a new AI-driven mock interview session.

    Picks a random problem matching the requested criteria and returns the
    interviewer's opening message.
    """
    result = await ai_start_interview(
        db=db,
        user_id=user["id"],
        company_style=body.company_style,
        difficulty=body.difficulty,
        topic=body.topic,
    )

    return {
        "status": "ok",
        "data": result,
    }


@router.post("/{interview_id}/message", summary="Send a message during the interview")
async def send_message(
    interview_id: str,
    body: SendMessageRequest,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Send a clarification question or thought-process update to the
    AI interviewer and receive a follow-up prompt.
    """
    result = await ai_process_message(
        db=db,
        interview_id=interview_id,
        user_id=user["id"],
        message=body.message,
    )

    return {
        "status": "ok",
        "data": result,
    }


@router.post("/{interview_id}/submit", summary="Submit code during the interview")
async def submit_solution(
    interview_id: str,
    body: SubmitCodeRequest,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Submit the candidate's code solution for execution and AI review."""
    result = await ai_submit_code(
        db=db,
        interview_id=interview_id,
        user_id=user["id"],
        code=body.code,
        language=body.language,
    )

    return {
        "status": "ok",
        "data": result,
    }


@router.post("/{interview_id}/end", summary="End the mock interview")
async def end_interview(
    interview_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """End the interview session and receive a comprehensive feedback report."""
    result = await ai_end_interview(
        db=db,
        interview_id=interview_id,
        user_id=user["id"],
    )

    return {
        "status": "ok",
        "data": result,
    }

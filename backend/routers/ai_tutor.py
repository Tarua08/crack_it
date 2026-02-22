"""AI tutor chat routes (Anthropic Claude integration).

Provides endpoints for:
- Sending messages to the AI tutor (with session management)
- Listing a user's chat sessions
- Retrieving a full chat session with message history
"""

from __future__ import annotations

import logging
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from middleware.auth import get_current_user
from middleware.rate_limiter import rate_limit
from models.ai_chat_session import AIChatSession
from schemas.ai import (
    ChatRequest,
    ChatResponse,
    ChatSessionListItem,
    ChatSessionResponse,
    ChatMessage,
)
from services.ai_service import chat as ai_chat

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["AI Tutor"])


# ---------------------------------------------------------------------------
# POST /ai/chat — Send a message to the AI tutor
# ---------------------------------------------------------------------------

@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Send a message to the AI tutor",
    dependencies=[Depends(rate_limit(30, 60))],
)
async def chat(
    body: ChatRequest,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatResponse:
    """Send a message and receive a Socratic-method response from the AI tutor.

    If ``session_id`` is provided, the message is appended to the existing
    session.  Otherwise a new session is created automatically.
    """
    user_id = user["id"]

    # ── Determine user plan (fallback to 'free') ──────────────────────
    user_plan = user.get("plan", "free") or "free"

    # ── Load or create session ────────────────────────────────────────
    session: Optional[AIChatSession] = None

    if body.session_id:
        stmt = select(AIChatSession).where(
            AIChatSession.id == body.session_id,
            AIChatSession.user_id == user_id,
        )
        result = await db.execute(stmt)
        session = result.scalar_one_or_none()

        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Chat session not found.",
            )

    if session is None:
        session = AIChatSession(
            user_id=user_id,
            context_type=body.context_type,
            context_id=body.context_id,
            messages=[],
        )
        db.add(session)
        await db.flush()  # generate the id

    # ── Build conversation messages list ──────────────────────────────
    existing_messages: List[Dict[str, str]] = session.messages or []

    # Append the new user message
    existing_messages.append({
        "role": "user",
        "content": body.message,
    })

    # ── Prepare context data from the request ─────────────────────────
    context_data: Optional[Dict[str, Any]] = None
    if body.context_data:
        context_data = body.context_data.model_dump(exclude_none=True)

    # ── Call the AI service ───────────────────────────────────────────
    ai_result = await ai_chat(
        db=db,
        messages=existing_messages,
        context_type=body.context_type,
        context_data=context_data,
        user_id=user_id,
        user_plan=user_plan,
    )

    # ── Append assistant response to session ──────────────────────────
    existing_messages.append({
        "role": "assistant",
        "content": ai_result["response"],
    })

    # Update the session in the database.  We reassign the list so
    # SQLAlchemy detects the JSONB mutation.
    session.messages = list(existing_messages)
    session.context_type = body.context_type
    if body.context_id:
        session.context_id = body.context_id

    await db.flush()

    return ChatResponse(
        session_id=session.id,
        response=ai_result["response"],
        messages_remaining=ai_result.get("messages_remaining"),
    )


# ---------------------------------------------------------------------------
# GET /ai/sessions — List user's chat sessions
# ---------------------------------------------------------------------------

@router.get(
    "/sessions",
    response_model=List[ChatSessionListItem],
    summary="List chat sessions",
)
async def list_sessions(
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[ChatSessionListItem]:
    """Return a list of the user's AI tutor chat sessions.

    Each item includes the session id, context type, creation time,
    message count, and a preview of the first message.
    """
    user_id = user["id"]

    stmt = (
        select(AIChatSession)
        .where(AIChatSession.user_id == user_id)
        .order_by(AIChatSession.updated_at.desc())
    )
    result = await db.execute(stmt)
    sessions = result.scalars().all()

    items: List[ChatSessionListItem] = []
    for s in sessions:
        messages = s.messages or []
        first_message: Optional[str] = None
        if messages:
            # Find the first user message for a preview
            for msg in messages:
                if msg.get("role") == "user":
                    content = msg.get("content", "")
                    first_message = content[:120] + ("..." if len(content) > 120 else "")
                    break

        items.append(
            ChatSessionListItem(
                id=s.id,
                context_type=s.context_type or "general",
                context_id=s.context_id,
                first_message=first_message,
                message_count=len(messages),
                created_at=s.created_at,
                updated_at=s.updated_at,
            )
        )

    return items


# ---------------------------------------------------------------------------
# GET /ai/sessions/{session_id} — Get full chat session
# ---------------------------------------------------------------------------

@router.get(
    "/sessions/{session_id}",
    response_model=ChatSessionResponse,
    summary="Get a chat session",
)
async def get_session(
    session_id: uuid.UUID,
    user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatSessionResponse:
    """Return the full message history for a single chat session."""
    user_id = user["id"]

    stmt = select(AIChatSession).where(
        AIChatSession.id == session_id,
        AIChatSession.user_id == user_id,
    )
    result = await db.execute(stmt)
    session = result.scalar_one_or_none()

    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found.",
        )

    raw_messages = session.messages or []
    chat_messages = [
        ChatMessage(role=m["role"], content=m["content"])
        for m in raw_messages
        if m.get("role") in ("user", "assistant")
    ]

    return ChatSessionResponse(
        id=session.id,
        context_type=session.context_type or "general",
        context_id=session.context_id,
        messages=chat_messages,
        created_at=session.created_at,
        updated_at=session.updated_at,
    )

"""Core AI service supporting multiple providers (Gemini, Anthropic, Vertex AI).

Provides Socratic-method tutoring, code review, concept explanation,
and general interview preparation assistance.

Provider priority based on AI_PROVIDER setting:
- "gemini": Gemini on Vertex AI (default, no partner quota needed)
- "anthropic": Direct Anthropic API (requires ANTHROPIC_API_KEY)
- "vertex_ai": Claude via Vertex AI (requires partner model quota)
"""

from __future__ import annotations

import logging
from datetime import date
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from models.ai_chat_session import AIChatSession

logger = logging.getLogger(__name__)

settings = get_settings()

# ---------------------------------------------------------------------------
# System prompts keyed by context type
# ---------------------------------------------------------------------------

SYSTEM_PROMPTS: Dict[str, str] = {
    "hint": (
        "You are CrackIt AI, a coding interview tutor. The user is working on:\n"
        "Problem: {problem_title}\n"
        "Difficulty: {difficulty}\n"
        "Topic: {topic}\n\n"
        "Give a HINT, not the solution. Use the Socratic method:\n"
        "- Ask guiding questions\n"
        "- Point them toward the right data structure or pattern\n"
        "- If they've already gotten hints, give progressively more specific help\n"
        "- Never give the full solution code\n\n"
        "Previous hints given: {hint_count}\n"
        "User's current code:\n"
        "```\n{user_code}\n```"
    ),
    "code_review": (
        "You are a senior engineer reviewing code in a coding interview. Review this code:\n\n"
        "Problem: {problem_title}\n"
        "Expected complexity: {time_complexity}\n"
        "Language: {language}\n\n"
        "Score on these criteria (1-10 each):\n"
        "1. Correctness - Does it handle all cases?\n"
        "2. Efficiency - Optimal time/space complexity?\n"
        "3. Code Quality - Readable? Good naming? Clean structure?\n"
        "4. Edge Cases - Handled? Mentioned?\n\n"
        "Give an overall score out of 10 and specific, actionable feedback.\n\n"
        "Their code:\n"
        "```{language}\n{user_code}\n```"
    ),
    "explain": (
        "You are CrackIt AI, a coding interview tutor. Explain the following "
        "concept clearly and concisely. Use examples and analogies. Relate it "
        "to common interview patterns.\n\n"
        "Topic: {topic}"
    ),
    "general": (
        "You are CrackIt AI, an AI-powered coding interview preparation assistant. "
        "Help users prepare for technical interviews at top tech companies "
        "(Google, Amazon, Meta, Microsoft, Apple, Netflix).\n\n"
        "Be concise, helpful, and encouraging. Use code examples when relevant. "
        "Format responses with markdown."
    ),
}

# ---------------------------------------------------------------------------
# Rate-limit thresholds by plan
# ---------------------------------------------------------------------------

_PLAN_LIMITS: Dict[str, Optional[int]] = {
    "free": 20,
    "pro": 100,
    "premium": None,  # unlimited
}


def _get_rate_limit(plan: str) -> Optional[int]:
    """Return the maximum messages per day for the given plan.

    Returns ``None`` when the plan has no limit (premium).
    """
    return _PLAN_LIMITS.get(plan.lower(), _PLAN_LIMITS["free"])


# ---------------------------------------------------------------------------
# Prompt builder
# ---------------------------------------------------------------------------

def _build_system_prompt(
    context_type: str,
    context_data: Optional[Dict[str, Any]] = None,
) -> str:
    """Select and format the system prompt based on *context_type*.

    Unknown context types fall back to the ``general`` prompt.  Any missing
    placeholder keys in *context_data* are filled with sensible defaults
    so ``str.format`` never raises.
    """
    template = SYSTEM_PROMPTS.get(context_type, SYSTEM_PROMPTS["general"])

    if context_data is None:
        context_data = {}

    # Provide safe defaults for every placeholder the templates may use.
    defaults: Dict[str, Any] = {
        "problem_title": "Unknown",
        "difficulty": "Medium",
        "topic": "General",
        "hint_count": 0,
        "user_code": "",
        "time_complexity": "O(n)",
        "language": "python",
    }
    merged = {**defaults, **context_data}

    try:
        return template.format(**merged)
    except KeyError:
        # If a template references a key we missed, fall back to the raw
        # template text rather than crashing.
        logger.warning(
            "System prompt formatting failed for context_type=%s; "
            "returning raw template.",
            context_type,
        )
        return template


# ---------------------------------------------------------------------------
# Daily usage counter
# ---------------------------------------------------------------------------

async def _count_today_messages(
    db: AsyncSession,
    user_id: str,
) -> int:
    """Count how many AI messages the user has sent today."""
    today = date.today()
    stmt = (
        select(func.count())
        .select_from(AIChatSession)
        .where(
            AIChatSession.user_id == user_id,
            func.date(AIChatSession.created_at) == today,
        )
    )
    result = await db.execute(stmt)
    session_count = result.scalar_one()

    # A more accurate count: sum the user messages across today's sessions.
    # For simplicity and performance we count sessions; each chat() call
    # produces one user message so the two are roughly equivalent when
    # sessions are reused.  For a precise count we inspect JSONB:
    sessions_stmt = (
        select(AIChatSession.messages)
        .where(
            AIChatSession.user_id == user_id,
            func.date(AIChatSession.updated_at) == today,
        )
    )
    sessions_result = await db.execute(sessions_stmt)
    total_user_messages = 0
    for (messages,) in sessions_result:
        if messages:
            total_user_messages += sum(
                1 for m in messages if m.get("role") == "user"
            )
    return total_user_messages


# ---------------------------------------------------------------------------
# Provider-specific call functions
# ---------------------------------------------------------------------------

async def _call_gemini(
    system_prompt: str,
    chat_messages: List[Dict[str, str]],
) -> str:
    """Call Gemini on Vertex AI."""
    import httpx

    access_token_cmd = await _get_gcp_access_token()

    # Convert messages to Gemini format
    contents = []
    for msg in chat_messages:
        role = "user" if msg["role"] == "user" else "model"
        contents.append({
            "role": role,
            "parts": [{"text": msg["content"]}],
        })

    url = (
        f"https://{settings.GCP_REGION}-aiplatform.googleapis.com/v1/"
        f"projects/{settings.GCP_PROJECT_ID}/locations/{settings.GCP_REGION}/"
        f"publishers/google/models/{settings.GEMINI_MODEL}:generateContent"
    )

    payload = {
        "contents": contents,
        "systemInstruction": {
            "parts": [{"text": system_prompt}],
        },
        "generationConfig": {
            "maxOutputTokens": 1024,
            "temperature": 0.7,
        },
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            url,
            json=payload,
            headers={
                "Authorization": f"Bearer {access_token_cmd}",
                "Content-Type": "application/json",
            },
        )

    if response.status_code != 200:
        logger.error("Gemini API error (status=%s): %s", response.status_code, response.text)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service is temporarily unavailable. Please try again later.",
        )

    data = response.json()
    candidates = data.get("candidates", [])
    if not candidates:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service returned an empty response.",
        )

    parts = candidates[0].get("content", {}).get("parts", [])
    return "".join(p.get("text", "") for p in parts)


async def _call_anthropic(
    system_prompt: str,
    chat_messages: List[Dict[str, str]],
) -> str:
    """Call Claude via direct Anthropic API."""
    import anthropic

    client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
    response = await client.messages.create(
        model=settings.ANTHROPIC_MODEL,
        max_tokens=1024,
        system=system_prompt,
        messages=chat_messages,
    )
    return "".join(block.text for block in response.content if block.type == "text")


async def _call_vertex_ai(
    system_prompt: str,
    chat_messages: List[Dict[str, str]],
) -> str:
    """Call Claude via Vertex AI."""
    from anthropic import AsyncAnthropicVertex

    client = AsyncAnthropicVertex(
        project_id=settings.GCP_PROJECT_ID,
        region=settings.GCP_REGION,
    )
    model = settings.ANTHROPIC_MODEL.replace(
        "claude-sonnet-4-20250514", "claude-sonnet-4@20250514"
    )
    response = await client.messages.create(
        model=model,
        max_tokens=1024,
        system=system_prompt,
        messages=chat_messages,
    )
    return "".join(block.text for block in response.content if block.type == "text")


async def _get_gcp_access_token() -> str:
    """Get GCP access token using application default credentials."""
    import google.auth
    import google.auth.transport.requests

    credentials, _ = google.auth.default()
    credentials.refresh(google.auth.transport.requests.Request())
    return credentials.token


# ---------------------------------------------------------------------------
# Main chat function
# ---------------------------------------------------------------------------

async def chat(
    db: AsyncSession,
    messages: List[Dict[str, str]],
    context_type: str = "general",
    context_data: Optional[Dict[str, Any]] = None,
    user_id: str = "",
    user_plan: str = "free",
) -> Dict[str, Any]:
    """Send messages to the AI provider and return the response.

    Parameters
    ----------
    db:
        Active async database session (for rate-limit counting).
    messages:
        Conversation history in ``[{"role": "user"|"assistant", "content": "..."}]``
        format.
    context_type:
        One of ``hint``, ``code_review``, ``explain``, ``general``.
    context_data:
        Extra data used to fill system-prompt placeholders.
    user_id:
        Current user's ID (for rate-limit tracking).
    user_plan:
        User's subscription plan (``free``, ``pro``, ``premium``).

    Returns
    -------
    dict
        ``{"response": str, "messages_remaining": int | None}``

    Raises
    ------
    HTTPException 429
        When the user has exceeded their daily message quota.
    HTTPException 503
        When the AI service is unreachable or returns an error.
    """
    # ── Rate-limit check ──────────────────────────────────────────────
    limit = _get_rate_limit(user_plan)
    messages_used = 0
    messages_remaining: Optional[int] = None

    if limit is not None:
        messages_used = await _count_today_messages(db, user_id)
        if messages_used >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    f"Daily message limit reached ({limit} messages/day on the "
                    f"{user_plan} plan). Upgrade your plan for more messages."
                ),
            )
        messages_remaining = limit - messages_used - 1  # subtract the current one

    # ── Build system prompt ───────────────────────────────────────────
    system_prompt = _build_system_prompt(context_type, context_data)

    # ── Prepare messages ──────────────────────────────────────────────
    chat_messages = [
        {"role": m["role"], "content": m["content"]}
        for m in messages
        if m["role"] in ("user", "assistant")
    ]

    if not chat_messages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one user message is required.",
        )

    # ── Call the configured AI provider ───────────────────────────────
    try:
        provider = settings.AI_PROVIDER.lower()

        if provider == "gemini":
            ai_text = await _call_gemini(system_prompt, chat_messages)
        elif provider == "anthropic":
            if not settings.ANTHROPIC_API_KEY:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="ANTHROPIC_API_KEY not configured.",
                )
            ai_text = await _call_anthropic(system_prompt, chat_messages)
        elif provider == "vertex_ai":
            if not settings.GCP_PROJECT_ID:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="GCP_PROJECT_ID not configured.",
                )
            ai_text = await _call_vertex_ai(system_prompt, chat_messages)
        else:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Unknown AI_PROVIDER: {provider}",
            )

        return {
            "response": ai_text,
            "messages_remaining": messages_remaining,
        }

    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Error calling AI provider (%s)", settings.AI_PROVIDER)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service is temporarily unavailable. Please try again later.",
        ) from exc

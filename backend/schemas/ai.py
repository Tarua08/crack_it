from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ChatMessage(BaseModel):
    role: str
    content: str = Field(..., min_length=1)

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        allowed = {"user", "assistant", "system"}
        if v.lower() not in allowed:
            raise ValueError(f"role must be one of: {', '.join(sorted(allowed))}")
        return v.lower()


class ContextData(BaseModel):
    """Optional context data for specialised prompts (hints, reviews, etc.)."""
    problem_title: Optional[str] = None
    difficulty: Optional[str] = None
    topic: Optional[str] = None
    hint_count: Optional[int] = 0
    user_code: Optional[str] = None
    time_complexity: Optional[str] = None
    language: Optional[str] = "python"


class ChatRequest(BaseModel):
    session_id: Optional[UUID] = None
    message: str = Field(..., min_length=1, max_length=5000)
    context_type: str = "general"
    context_id: Optional[str] = Field(None, max_length=200)
    context_data: Optional[ContextData] = None

    @field_validator("context_type")
    @classmethod
    def validate_context_type(cls, v: str) -> str:
        allowed = {"general", "hint", "code_review", "explain", "problem_help", "mock_interview"}
        if v.lower() not in allowed:
            raise ValueError(
                f"context_type must be one of: {', '.join(sorted(allowed))}"
            )
        return v.lower()


class ChatResponse(BaseModel):
    session_id: UUID
    response: str
    messages_remaining: Optional[int] = None


class ChatSessionListItem(BaseModel):
    """Lightweight session summary for the sessions list."""
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    context_type: str
    context_id: Optional[str] = None
    first_message: Optional[str] = None
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class ChatSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    context_type: str
    context_id: Optional[str] = None
    messages: list[ChatMessage] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SubmissionCreate(BaseModel):
    problem_id: int = Field(..., gt=0)
    language: str = Field(..., min_length=1, max_length=30)
    code: str = Field(..., min_length=1)
    time_spent_seconds: Optional[int] = Field(None, ge=0)

    @field_validator("language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        allowed = {
            "python",
            "python3",
            "java",
            "javascript",
            "typescript",
            "cpp",
            "c",
            "go",
            "rust",
            "kotlin",
            "swift",
            "csharp",
            "ruby",
            "scala",
        }
        if v.lower() not in allowed:
            raise ValueError(
                f"language must be one of: {', '.join(sorted(allowed))}"
            )
        return v.lower()


class SubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    problem_id: int
    language: str
    code: str
    status: str
    runtime_ms: Optional[int] = None
    memory_kb: Optional[int] = None
    test_cases_passed: Optional[int] = None
    test_cases_total: Optional[int] = None
    ai_review: Optional[str] = None
    ai_score: Optional[float] = Field(None, ge=0.0, le=100.0)
    time_spent_seconds: Optional[int] = None
    hints_used: int = 0
    submitted_at: datetime


class SubmissionListResponse(BaseModel):
    submissions: list[SubmissionResponse]
    total: int = Field(..., ge=0)

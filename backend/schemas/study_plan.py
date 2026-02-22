from datetime import datetime
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class StudyPlanGenerate(BaseModel):
    target_company: str = Field(..., min_length=1, max_length=100)
    days_available: int = Field(..., ge=1, le=365)
    experience_level: str

    @field_validator("experience_level")
    @classmethod
    def validate_experience_level(cls, v: str) -> str:
        allowed = {"beginner", "intermediate", "advanced", "expert"}
        if v.lower() not in allowed:
            raise ValueError(
                f"experience_level must be one of: {', '.join(sorted(allowed))}"
            )
        return v.lower()


class StudyPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    target_company_id: Optional[int] = None
    total_days: int
    experience_level: str
    plan_data: dict[str, Any] = Field(default_factory=dict)
    status: str = "active"
    current_day: int = 1
    created_at: datetime


class StudyPlanProgressUpdate(BaseModel):
    current_day: Optional[int] = Field(None, ge=1)
    status: Optional[str] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            allowed = {"active", "paused", "completed", "abandoned"}
            if v.lower() not in allowed:
                raise ValueError(
                    f"status must be one of: {', '.join(sorted(allowed))}"
                )
            return v.lower()
        return v

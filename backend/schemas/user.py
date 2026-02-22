from datetime import date, datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserBase(BaseModel):
    email: EmailStr
    display_name: Optional[str] = None


class UserCreate(BaseModel):
    firebase_uid: str = Field(..., min_length=1, max_length=128)
    email: EmailStr
    display_name: Optional[str] = Field(None, max_length=100)


class UserUpdate(BaseModel):
    display_name: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)
    target_company: Optional[str] = Field(None, max_length=100)
    experience_level: Optional[str] = Field(None, max_length=50)
    daily_goal: Optional[int] = Field(None, ge=1, le=50)

    @field_validator("experience_level")
    @classmethod
    def validate_experience_level(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            allowed = {"beginner", "intermediate", "advanced", "expert"}
            if v.lower() not in allowed:
                raise ValueError(
                    f"experience_level must be one of: {', '.join(sorted(allowed))}"
                )
            return v.lower()
        return v


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    firebase_uid: str
    email: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    plan: str = "free"
    target_company: Optional[str] = None
    experience_level: Optional[str] = None
    daily_goal: int = 5
    streak_count: int = 0
    longest_streak: int = 0
    last_active_date: Optional[date] = None
    created_at: datetime

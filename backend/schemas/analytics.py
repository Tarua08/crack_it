from datetime import date
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class OverviewStats(BaseModel):
    problems_solved: int = Field(0, ge=0)
    problems_attempted: int = Field(0, ge=0)
    current_streak: int = Field(0, ge=0)
    longest_streak: int = Field(0, ge=0)
    accuracy_pct: float = Field(0.0, ge=0.0, le=100.0)
    global_rank: Optional[int] = Field(None, ge=1)


class TopicMastery(BaseModel):
    topic_name: str
    topic_slug: str
    mastery_score: float = Field(..., ge=0.0, le=100.0)
    problems_solved: int = Field(0, ge=0)
    problems_total: int = Field(0, ge=0)


class ActivityDay(BaseModel):
    date: date
    problems_solved: int = Field(0, ge=0)
    time_spent_seconds: int = Field(0, ge=0)
    xp_earned: int = Field(0, ge=0)


class RecommendedProblem(BaseModel):
    id: int
    title: str
    slug: str
    difficulty: str
    topic_name: Optional[str] = None
    reason: str

    @field_validator("difficulty")
    @classmethod
    def validate_difficulty(cls, v: str) -> str:
        allowed = {"Easy", "Medium", "Hard"}
        if v not in allowed:
            raise ValueError(f"difficulty must be one of: {', '.join(sorted(allowed))}")
        return v

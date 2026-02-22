"""ORM model package.

Import all models here so that Alembic and the application can discover
them by simply importing this package.
"""

from database import Base  # noqa: F401 – re-export for Alembic

from models.user import User
from models.topic import Topic
from models.company import Company
from models.problem import CompanyProblem, Problem
from models.submission import Submission
from models.user_progress import UserProgress
from models.study_plan import StudyPlan
from models.daily_activity import DailyActivity
from models.mock_interview import MockInterview
from models.ai_chat_session import AIChatSession

__all__: list[str] = [
    "Base",
    "User",
    "Topic",
    "Company",
    "Problem",
    "CompanyProblem",
    "Submission",
    "UserProgress",
    "StudyPlan",
    "DailyActivity",
    "MockInterview",
    "AIChatSession",
]

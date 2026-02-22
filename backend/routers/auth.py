"""Authentication and user-profile routes."""

from __future__ import annotations

from typing import Any, Dict, Optional
from uuid import UUID

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from middleware.auth import get_current_user, verify_firebase_token
from models.user import User
from schemas.user import UserResponse, UserUpdate
from services.auth_service import get_or_create_user, update_user_profile

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ── Schemas for request bodies ──────────────────────────────────────

class SignupExtra:
    """Optional extra fields accepted during signup."""

    def __init__(
        self,
        display_name: Optional[str] = Body(None, max_length=100),
        target_company: Optional[str] = Body(None, max_length=50),
        experience_level: Optional[str] = Body(None, max_length=20),
    ):
        self.display_name = display_name
        self.target_company = target_company
        self.experience_level = experience_level


# ── Routes ──────────────────────────────────────────────────────────


@router.post(
    "/login",
    summary="Log in with Firebase token",
    response_model=UserResponse,
)
async def login(
    token_data: Dict[str, Any] = Depends(verify_firebase_token),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    """Exchange a Firebase ID token for an application session.

    The token is passed via the ``Authorization: Bearer <token>`` header.
    If the user does not exist yet a record is created automatically.
    """
    firebase_uid: str = token_data["uid"]
    email: str = token_data.get("email", "")
    name: Optional[str] = token_data.get("name")

    user = await get_or_create_user(
        db=db,
        firebase_uid=firebase_uid,
        email=email,
        display_name=name,
    )

    return UserResponse.model_validate(user)


@router.post(
    "/signup",
    summary="Register a new account",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def signup(
    token_data: Dict[str, Any] = Depends(verify_firebase_token),
    db: AsyncSession = Depends(get_db),
    display_name: Optional[str] = Body(None, max_length=100),
    target_company: Optional[str] = Body(None, max_length=50),
    experience_level: Optional[str] = Body(None, max_length=20),
) -> UserResponse:
    """Create a new user from a Firebase ID token.

    Accepts optional profile fields (``display_name``, ``target_company``,
    ``experience_level``) in the JSON body so they can be set at
    registration time.
    """
    firebase_uid: str = token_data["uid"]
    email: str = token_data.get("email", "")
    token_name: Optional[str] = token_data.get("name")

    # Prefer the explicitly-provided display_name; fall back to token claim
    effective_name = display_name or token_name

    user = await get_or_create_user(
        db=db,
        firebase_uid=firebase_uid,
        email=email,
        display_name=effective_name,
    )

    # Apply any extra signup fields if provided
    extra_updates: Dict[str, Any] = {}
    if target_company is not None:
        extra_updates["target_company"] = target_company
    if experience_level is not None:
        extra_updates["experience_level"] = experience_level
    # If display_name was explicitly passed, ensure it's set even on
    # an existing record (e.g. user signed up via Google first).
    if display_name is not None and user.display_name != display_name:
        extra_updates["display_name"] = display_name

    if extra_updates:
        user = await update_user_profile(db, user.id, extra_updates)

    return UserResponse.model_validate(user)


@router.get(
    "/me",
    summary="Get current user profile",
    response_model=UserResponse,
)
async def get_me(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    """Return the authenticated user's profile.

    Uses the ``get_current_user`` dependency which already resolves the
    Firebase token to a local user record.
    """
    from sqlalchemy import select as sa_select

    stmt = sa_select(User).where(User.firebase_uid == current_user["firebase_uid"])
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    return UserResponse.model_validate(user)


@router.patch(
    "/me",
    summary="Update current user profile",
    response_model=UserResponse,
)
async def update_me(
    payload: UserUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    """Partially update the authenticated user's profile.

    Accepts fields: ``display_name``, ``avatar_url``, ``target_company``,
    ``experience_level``, ``daily_goal``.
    """
    from sqlalchemy import select as sa_select

    # Resolve full user object from DB
    stmt = sa_select(User).where(User.firebase_uid == current_user["firebase_uid"])
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        return UserResponse.model_validate(user)

    updated_user = await update_user_profile(db, user.id, updates)

    if updated_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found after update.",
        )

    return UserResponse.model_validate(updated_user)

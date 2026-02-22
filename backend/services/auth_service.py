"""Authentication service — user lookup and creation logic."""

from __future__ import annotations

import uuid
from typing import Any, Dict, Optional

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from models.user import User


async def get_or_create_user(
    db: AsyncSession,
    firebase_uid: str,
    email: str,
    display_name: Optional[str] = None,
) -> User:
    """Return the existing user for *firebase_uid*, creating one if needed.

    Parameters
    ----------
    db:
        Active async database session (caller manages commit/rollback).
    firebase_uid:
        The ``uid`` claim from the verified Firebase ID token.
    email:
        Email address from the Firebase token.
    display_name:
        Optional display name from the Firebase token or signup form.

    Returns
    -------
    User
        The ORM user instance (either existing or freshly created).
    """
    stmt = select(User).where(User.firebase_uid == firebase_uid)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if user is not None:
        return user

    # Create new user record
    user = User(
        firebase_uid=firebase_uid,
        email=email,
        display_name=display_name or "",
    )
    db.add(user)
    await db.flush()
    # Refresh to load server-side defaults (id, plan, daily_goal, etc.)
    await db.refresh(user)
    return user


async def update_user_profile(
    db: AsyncSession,
    user_id: uuid.UUID,
    updates: Dict[str, Any],
) -> Optional[User]:
    """Partially update profile fields for the given user.

    Parameters
    ----------
    db:
        Active async database session.
    user_id:
        Primary key of the user to update.
    updates:
        Dictionary of field names to new values.  ``None`` values are
        skipped so callers can pass ``model.model_dump(exclude_unset=True)``
        directly.

    Returns
    -------
    User | None
        The refreshed user, or ``None`` if no user with that id exists.
    """
    # Filter out None values — only update fields explicitly provided
    clean = {k: v for k, v in updates.items() if v is not None}

    if not clean:
        # Nothing to update; just return the current user
        stmt = select(User).where(User.id == user_id)
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    stmt = (
        update(User)
        .where(User.id == user_id)
        .values(**clean)
        .returning(User)
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if user is not None:
        await db.flush()
        await db.refresh(user)

    return user

"""Firebase authentication middleware and FastAPI dependencies."""

from __future__ import annotations

from typing import Any, Dict, Optional

import firebase_admin
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth as firebase_auth, credentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from database import get_db

settings = get_settings()

# ── Firebase initialisation ──────────────────────────────────────────
_firebase_app: Optional[firebase_admin.App] = None


def _get_firebase_app() -> firebase_admin.App:
    """Lazily initialise and return the Firebase Admin SDK app."""
    global _firebase_app
    if _firebase_app is not None:
        return _firebase_app

    if settings.FIREBASE_CREDENTIALS_PATH:
        cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
    else:
        # Fall back to Application Default Credentials
        cred = credentials.ApplicationDefault()

    _firebase_app = firebase_admin.initialize_app(
        cred,
        {"projectId": settings.FIREBASE_PROJECT_ID} if settings.FIREBASE_PROJECT_ID else None,
    )
    return _firebase_app


# ── Security scheme ──────────────────────────────────────────────────
_bearer_scheme = HTTPBearer(auto_error=False)


async def verify_firebase_token(
    request: Request,
    credential: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> Dict[str, Any]:
    """Extract and verify the Firebase ID token from the Authorization header.

    Returns the decoded token claims on success.  Raises *401* otherwise.
    """
    if credential is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credential.credentials
    try:
        _get_firebase_app()
        decoded_token: Dict[str, Any] = firebase_auth.verify_id_token(token)
        return decoded_token
    except firebase_admin.exceptions.FirebaseError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired token: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token verification failed.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


async def get_current_user(
    token_data: Dict[str, Any] = Depends(verify_firebase_token),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Return the application user corresponding to the Firebase UID.

    If no user row exists yet (first login), a new record is created
    automatically so downstream code always has a valid user.

    Note: This returns a plain dict until the User ORM model is fully
    fleshed out.  Replace with a proper model query once models are ready.
    """
    firebase_uid: str = token_data["uid"]
    email: Optional[str] = token_data.get("email")
    name: Optional[str] = token_data.get("name")

    # Attempt to import the User model.  If models are not yet defined we
    # fall back to returning token data directly so the stub routers work.
    try:
        from models.user import User

        stmt = select(User).where(User.firebase_uid == firebase_uid)
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()

        if user is None:
            user = User(
                firebase_uid=firebase_uid,
                email=email or "",
                display_name=name or "",
            )
            db.add(user)
            await db.flush()

        return {
            "id": str(user.id),
            "firebase_uid": user.firebase_uid,
            "email": user.email,
            "display_name": user.display_name,
            "plan": user.plan or "free",
        }
    except (ImportError, Exception):
        # Models not yet created -- return raw token data as a fallback.
        return {
            "id": firebase_uid,
            "firebase_uid": firebase_uid,
            "email": email or "",
            "display_name": name or "",
        }

"""Shared pytest fixtures for the CrackIt AI backend test suite.

Provides:
- An async in-memory SQLite database (via aiosqlite) for isolation.
- Custom SQLite type compilation for PostgreSQL-specific types (JSONB, UUID).
- A mock Firebase auth dependency that returns a test user.
- An httpx.AsyncClient wired to the FastAPI app.
"""

from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, AsyncGenerator, Dict
from unittest.mock import AsyncMock, patch

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)


# ---------------------------------------------------------------------------
# SQLite compatibility: compile PostgreSQL-specific types to SQLite equivalents
# ---------------------------------------------------------------------------
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.types import JSON, String


def _compile_jsonb_for_sqlite(type_, compiler, **kw):
    """Render JSONB as JSON for SQLite."""
    return "JSON"


def _compile_pg_uuid_for_sqlite(type_, compiler, **kw):
    """Render PostgreSQL UUID as CHAR(36) for SQLite."""
    return "CHAR(36)"


# Register the type compilation adapters for SQLite
from sqlalchemy.ext.compiler import compiles

compiles(JSONB, "sqlite")(_compile_jsonb_for_sqlite)
compiles(PG_UUID, "sqlite")(_compile_pg_uuid_for_sqlite)


# ---------------------------------------------------------------------------
# Test user constants
# ---------------------------------------------------------------------------
TEST_USER_FIREBASE_UID = "test_firebase_uid_123"
TEST_USER_EMAIL = "testuser@example.com"
TEST_USER_DISPLAY_NAME = "Test User"
TEST_USER_ID = uuid.uuid4()


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture(scope="session")
def anyio_backend():
    """Force pytest-asyncio to use asyncio backend."""
    return "asyncio"


@pytest_asyncio.fixture(scope="function")
async def test_engine():
    """Create an async in-memory SQLite engine for each test.

    Registers a listener that:
    - Creates a ``gen_random_uuid()`` SQL function so that PostgreSQL
      server_default expressions work on SQLite.
    - Registers ``before_flush`` events to assign UUIDs on the Python side
      (since SQLite cannot return server-generated UUIDs via RETURNING).
    """
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        echo=False,
    )

    @event.listens_for(engine.sync_engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, connection_record):
        """Register custom SQL functions and PRAGMAs for SQLite."""
        dbapi_connection.create_function(
            "gen_random_uuid", 0, lambda: str(uuid.uuid4())
        )

    yield engine
    await engine.dispose()


def _assign_uuid_defaults(session, flush_context, instances):
    """Before flush: assign Python-side UUID defaults for new objects.

    SQLite cannot return server_default values via RETURNING, so we
    assign UUID primary keys on the Python side before the INSERT.
    """
    for obj in session.new:
        mapper = obj.__class__.__mapper__ if hasattr(obj.__class__, '__mapper__') else None
        if mapper is None:
            continue
        for col in mapper.columns:
            if (
                col.primary_key
                and hasattr(col.type, 'impl')
                and col.type.impl.__class__.__name__ in ('CHAR', 'String', 'Uuid')
                and getattr(obj, col.key) is None
            ):
                setattr(obj, col.key, uuid.uuid4())
            elif (
                col.primary_key
                and col.type.__class__.__name__ in ('UUID', 'Uuid')
                and getattr(obj, col.key) is None
            ):
                setattr(obj, col.key, uuid.uuid4())


@pytest_asyncio.fixture(scope="function")
async def test_db(test_engine) -> AsyncGenerator[AsyncSession, None]:
    """Create all tables and yield an async session, then tear down."""
    from database import Base

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )

    async with session_factory() as session:
        yield session

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.fixture
def test_user_dict() -> Dict[str, Any]:
    """Return a plain dict representing the authenticated test user."""
    return {
        "id": str(TEST_USER_ID),
        "firebase_uid": TEST_USER_FIREBASE_UID,
        "email": TEST_USER_EMAIL,
        "display_name": TEST_USER_DISPLAY_NAME,
        "plan": "free",
    }


@pytest.fixture
def mock_firebase_token_data() -> Dict[str, Any]:
    """Return decoded Firebase token claims for the test user."""
    return {
        "uid": TEST_USER_FIREBASE_UID,
        "email": TEST_USER_EMAIL,
        "name": TEST_USER_DISPLAY_NAME,
        "email_verified": True,
    }


def _make_session_factory(test_engine):
    """Create an async session factory bound to the test engine."""
    from sqlalchemy.orm import Session as SyncSession

    factory = async_sessionmaker(
        bind=test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )

    # Register a before_flush listener on the underlying sync session class
    # to assign UUID defaults before the INSERT.  This works around SQLite
    # not supporting RETURNING for server_default generated values.
    @event.listens_for(SyncSession, "before_flush")
    def _before_flush(session, flush_context, instances):
        for obj in session.new:
            mapper = getattr(obj.__class__, '__mapper__', None)
            if mapper is None:
                continue
            for col in mapper.columns:
                if col.primary_key and getattr(obj, col.key) is None:
                    col_type_name = col.type.__class__.__name__
                    if col_type_name in ('UUID', 'Uuid'):
                        setattr(obj, col.key, uuid.uuid4())

    return factory


def _make_override_get_db(session_factory):
    """Create a get_db override that uses the test session factory."""
    async def _override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
            finally:
                await session.close()
    return _override_get_db


@pytest_asyncio.fixture(scope="function")
async def client(test_engine, test_user_dict, mock_firebase_token_data):
    """Yield an httpx.AsyncClient with dependency overrides.

    - ``get_db`` is overridden to use the in-memory test database.
    - ``verify_firebase_token`` is overridden to skip real Firebase verification.
    - ``get_current_user`` is overridden to return the test user dict.
    - The lifespan is replaced with a no-op so we don't hit Postgres/Redis.
    """
    from database import Base, get_db
    from main import app
    from middleware.auth import get_current_user, verify_firebase_token

    # Create tables in the test engine
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    test_session_factory = _make_session_factory(test_engine)

    async def _override_verify_firebase_token():
        return mock_firebase_token_data

    async def _override_get_current_user():
        return test_user_dict

    # Apply overrides
    app.dependency_overrides[get_db] = _make_override_get_db(test_session_factory)
    app.dependency_overrides[verify_firebase_token] = _override_verify_firebase_token
    app.dependency_overrides[get_current_user] = _override_get_current_user

    # Replace lifespan so we don't try to connect to Postgres or Redis
    original_lifespan = app.router.lifespan_context

    @asynccontextmanager
    async def _noop_lifespan(app):
        yield

    app.router.lifespan_context = _noop_lifespan

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    # Restore
    app.dependency_overrides.clear()
    app.router.lifespan_context = original_lifespan

    # Drop tables
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(scope="function")
async def unauthenticated_client(test_engine):
    """Yield an httpx.AsyncClient with NO auth overrides.

    Only ``get_db`` is overridden; Firebase verification is left intact
    so that requests without valid tokens return 401.
    """
    from database import Base, get_db
    from main import app

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    test_session_factory = _make_session_factory(test_engine)

    # Only override DB -- leave auth as-is (will require real Firebase token)
    app.dependency_overrides[get_db] = _make_override_get_db(test_session_factory)

    original_lifespan = app.router.lifespan_context

    @asynccontextmanager
    async def _noop_lifespan(app):
        yield

    app.router.lifespan_context = _noop_lifespan

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    app.dependency_overrides.clear()
    app.router.lifespan_context = original_lifespan

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(scope="function")
async def seeded_client(test_engine, test_user_dict, mock_firebase_token_data):
    """Like ``client`` but also seeds the DB with a test user and sample problems."""
    from database import Base, get_db
    from main import app
    from middleware.auth import get_current_user, verify_firebase_token
    from models.user import User

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    test_session_factory = _make_session_factory(test_engine)

    # Seed user
    async with test_session_factory() as session:
        user = User(
            id=TEST_USER_ID,
            firebase_uid=TEST_USER_FIREBASE_UID,
            email=TEST_USER_EMAIL,
            display_name=TEST_USER_DISPLAY_NAME,
        )
        session.add(user)
        await session.commit()

    async def _override_verify_firebase_token():
        return mock_firebase_token_data

    async def _override_get_current_user():
        return test_user_dict

    app.dependency_overrides[get_db] = _make_override_get_db(test_session_factory)
    app.dependency_overrides[verify_firebase_token] = _override_verify_firebase_token
    app.dependency_overrides[get_current_user] = _override_get_current_user

    original_lifespan = app.router.lifespan_context

    @asynccontextmanager
    async def _noop_lifespan(app):
        yield

    app.router.lifespan_context = _noop_lifespan

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    app.dependency_overrides.clear()
    app.router.lifespan_context = original_lifespan

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

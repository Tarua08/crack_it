# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**CrackIt AI** — AI-powered coding interview preparation platform targeting software engineers preparing for Google, Amazon, Meta, Microsoft, Apple, Netflix.

**Status**: Planning complete, no source code yet. Ready to begin Phase 1 implementation.

**Key docs** (read before doing any work):
- `PROJECT_STATUS.md` — Single source of truth for progress. Read first, update after every task.
- `IMPLEMENTATION_PLAN.md` — Full architecture, DB schema (11 tables), task specs with code templates.

## Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS + React Router v6
- **Backend**: FastAPI (async Python) + SQLAlchemy + Alembic migrations
- **Database**: PostgreSQL (with JSONB columns for flexible data) + Redis (caching/rate limiting)
- **Auth**: Firebase Auth (Google OAuth + email/password)
- **AI**: Anthropic Claude API (hints, code review, mock interviews, study plans)
- **Code Editor**: Monaco Editor (@monaco-editor/react)
- **Deployment**: GCP — Cloud Run (backend), Firebase Hosting (frontend), Cloud SQL, Memorystore
- **Payments**: Razorpay (India/UPI) + Stripe (international)

## Development Commands

```bash
# Local environment (once project is set up)
docker-compose up -d                          # Start postgres, redis, backend, frontend

# Frontend
cd frontend && npm install && npm run dev     # Dev server on :5173
npm run build                                 # Production build
npm run test                                  # Vitest
npm run lint                                  # ESLint

# Backend
cd backend && pip install -r requirements.txt
uvicorn main:app --reload                     # Dev server on :8000 (auto-docs at /docs)
pytest backend/tests/ -v                      # Run tests
alembic upgrade head                          # Run migrations
python -m seed.load                           # Seed database
```

## Architecture

```
React (Firebase Hosting) → FastAPI (Cloud Run) → PostgreSQL (Cloud SQL)
                                               → Redis (Memorystore)
                                               → Claude API (Anthropic)
                                               → Firebase Auth
```

**Backend layers**: `routers/` (API endpoints) → `services/` (business logic) → `models/` (SQLAlchemy ORM) with `schemas/` (Pydantic validation) and `middleware/` (auth, rate limiting, CORS).

**Frontend layers**: `pages/` (route-level) → `components/` (organized by feature: problems, dashboard, company, studyplan, tutor, mock) → `hooks/` (data fetching) → `contexts/` (Auth + App state). Uses path aliases (`@/components`, `@/hooks`).

## Key Architectural Patterns

- **AI rate limiting**: Free=20 msgs/day, Pro=100, Premium=unlimited. Redis-backed.
- **Adaptive engine** (`services/adaptive_engine.py`): Recommends problems based on topic mastery scores, target company, difficulty progression, and recency.
- **Code execution**: Sandboxed subprocess/Docker with 10s timeout, 256MB memory limit, no network.
- **JSONB usage**: Problems store hints, examples, starter_code, solution_code, and test_cases as JSONB for multi-language support.
- **State management**: React Context + hooks (no Redux). Auth via `AuthContext`, app state via `AppContext`.

## Workflow Rules

1. Always read `PROJECT_STATUS.md` before starting work
2. Always update `PROJECT_STATUS.md` after completing a task (status, date, notes)
3. Follow task ordering — tasks have dependencies (see task queue in PROJECT_STATUS.md)
4. Commit messages should include task number: `"Task 1.1: Project Setup complete"`
5. All new env vars must be added to `.env.example`
6. API responses always include `status`, `data`, `error` fields
7. All backend I/O uses async/await
8. Frontend must be mobile-responsive

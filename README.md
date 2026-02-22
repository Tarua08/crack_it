# CrackIt AI

AI-powered interview preparation and tutoring platform for job seekers.

## Prerequisites

- **Node.js** 20+
- **Python** 3.11+
- **Docker** & Docker Compose

## Quick Start (Docker)

```bash
# 1. Clone the repository
git clone <repo-url> && cd ai_tutor_job

# 2. Create your environment file
cp .env.example .env
# Fill in your API keys (Anthropic, Firebase, Razorpay/Stripe, etc.)

# 3. Start all services
docker-compose up --build
```

Once running:

| Service  | URL                        |
|----------|----------------------------|
| Frontend | http://localhost:5173      |
| Backend  | http://localhost:8000      |
| Postgres | localhost:5432             |
| Redis    | localhost:6379             |

## Manual Setup

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Documentation

See [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) for the full architecture, roadmap, and implementation details.

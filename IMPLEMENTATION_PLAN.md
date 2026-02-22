# 🚀 CrackIt AI — Implementation Plan for Claude

> **IMPORTANT**: Before starting any task, ALWAYS read `PROJECT_STATUS.md` first to know what's been done and what's next. After completing any task, UPDATE `PROJECT_STATUS.md` immediately.

---

## 📌 Project Overview

**CrackIt AI** is a production-level AI-powered coding interview preparation platform.  
- **Target Users**: Software engineers preparing for interviews at top tech companies (Google, Amazon, Meta, Microsoft, Apple, Netflix)
- **Core Value**: AI-adaptive learning that personalizes your preparation based on your level, target company, and weak areas
- **Stack**: React frontend + Python FastAPI backend + PostgreSQL + Redis + GCP
- **Revenue Model**: Freemium (Free / Pro ₹799/mo / Premium ₹1499/mo)

---

## 🏗️ Architecture Overview

```
┌──────────────────────────────────────────────────────┐
│                    FRONTEND (React)                   │
│         Firebase Hosting / Cloud CDN                  │
│                                                       │
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │Dashboard │ │ Problems │ │ Company  │ │  AI      │ │
│  │         │ │  Bank    │ │  Prep    │ │  Tutor   │ │
│  └────┬────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘ │
│       └───────────┴────────────┴─────────────┘       │
│                        │ API Calls                    │
└────────────────────────┼─────────────────────────────┘
                         │
┌────────────────────────┼─────────────────────────────┐
│              API GATEWAY (Cloud Run)                  │
│                  FastAPI Backend                       │
│                                                       │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐            │
│  │Auth      │ │Problem   │ │ AI Service│            │
│  │Service   │ │Service   │ │ (Claude/  │            │
│  │(Firebase)│ │          │ │  Gemini)  │            │
│  └──────────┘ └──────────┘ └───────────┘            │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐            │
│  │Study Plan│ │Analytics │ │ Code      │            │
│  │Generator │ │Service   │ │ Execution │            │
│  └──────────┘ └──────────┘ └───────────┘            │
└──────────┬────────────┬────────────┬─────────────────┘
           │            │            │
    ┌──────┴──┐   ┌─────┴────┐  ┌───┴─────┐
    │Cloud SQL│   │Memorystore│  │Cloud    │
    │Postgres │   │(Redis)   │  │Storage  │
    └─────────┘   └──────────┘  └─────────┘
```

---

## 📁 Project Structure

```
crackit-ai/
├── PROJECT_STATUS.md          # ⭐ ALWAYS read/update this file
├── IMPLEMENTATION_PLAN.md     # This file (the plan)
├── README.md                  # Project overview & setup
├── docker-compose.yml         # Local development setup
├── .env.example               # Environment variables template
│
├── frontend/                  # React Application
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── index.html
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css           # Global styles, fonts, Tailwind
│       ├── config/
│       │   ├── firebase.js     # Firebase initialization
│       │   ├── api.js          # Axios instance, interceptors
│       │   └── constants.js    # App constants, theme colors
│       ├── contexts/
│       │   ├── AuthContext.jsx  # Auth state management
│       │   └── AppContext.jsx   # Global app state
│       ├── hooks/
│       │   ├── useAuth.js
│       │   ├── useProblems.js
│       │   ├── useStudyPlan.js
│       │   └── useAITutor.js
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Sidebar.jsx
│       │   │   ├── Topbar.jsx
│       │   │   └── MainLayout.jsx
│       │   ├── ui/
│       │   │   ├── Button.jsx
│       │   │   ├── Card.jsx
│       │   │   ├── Badge.jsx
│       │   │   ├── ProgressBar.jsx
│       │   │   ├── Modal.jsx
│       │   │   ├── Tooltip.jsx
│       │   │   ├── Loading.jsx
│       │   │   └── RadarChart.jsx
│       │   ├── problems/
│       │   │   ├── ProblemList.jsx
│       │   │   ├── ProblemRow.jsx
│       │   │   ├── ProblemDetail.jsx
│       │   │   ├── ProblemFilters.jsx
│       │   │   └── CodeEditor.jsx      # Monaco Editor integration
│       │   ├── dashboard/
│       │   │   ├── StatsCards.jsx
│       │   │   ├── TopicMastery.jsx
│       │   │   ├── DifficultyBreakdown.jsx
│       │   │   ├── ActivityHeatmap.jsx
│       │   │   └── Recommendations.jsx
│       │   ├── company/
│       │   │   ├── CompanyGrid.jsx
│       │   │   ├── CompanyDetail.jsx
│       │   │   └── CompanyIntel.jsx
│       │   ├── studyplan/
│       │   │   ├── PlanGenerator.jsx
│       │   │   ├── PlanTimeline.jsx
│       │   │   └── DailyTask.jsx
│       │   ├── tutor/
│       │   │   ├── ChatInterface.jsx
│       │   │   ├── ChatMessage.jsx
│       │   │   └── QuickActions.jsx
│       │   └── mock/
│       │       ├── MockSetup.jsx
│       │       ├── MockSession.jsx
│       │       ├── MockTimer.jsx
│       │       └── MockFeedback.jsx
│       └── pages/
│           ├── DashboardPage.jsx
│           ├── ProblemsPage.jsx
│           ├── ProblemSolvePage.jsx
│           ├── CompanyPrepPage.jsx
│           ├── StudyPlanPage.jsx
│           ├── AITutorPage.jsx
│           ├── MockInterviewPage.jsx
│           ├── LoginPage.jsx
│           ├── SignupPage.jsx
│           ├── ProfilePage.jsx
│           ├── PricingPage.jsx
│           └── LandingPage.jsx
│
├── backend/                    # Python FastAPI Backend
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── main.py                 # FastAPI app entry
│   ├── config.py               # Settings, env vars
│   ├── database.py             # SQLAlchemy setup
│   ├── models/                 # Database models
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── problem.py
│   │   ├── submission.py
│   │   ├── study_plan.py
│   │   ├── mock_interview.py
│   │   └── user_progress.py
│   ├── schemas/                # Pydantic schemas
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── problem.py
│   │   ├── submission.py
│   │   ├── study_plan.py
│   │   └── ai.py
│   ├── routers/                # API routes
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── problems.py
│   │   ├── submissions.py
│   │   ├── study_plans.py
│   │   ├── ai_tutor.py
│   │   ├── mock_interview.py
│   │   ├── analytics.py
│   │   └── payments.py
│   ├── services/               # Business logic
│   │   ├── __init__.py
│   │   ├── ai_service.py       # Claude/Gemini API integration
│   │   ├── adaptive_engine.py  # Difficulty adaptation logic
│   │   ├── code_executor.py    # Sandboxed code execution
│   │   ├── study_plan_ai.py    # AI study plan generation
│   │   ├── mock_interview_ai.py
│   │   ├── code_reviewer.py    # AI code review
│   │   └── analytics_service.py
│   ├── middleware/
│   │   ├── auth.py             # Firebase token verification
│   │   ├── rate_limiter.py
│   │   └── cors.py
│   ├── utils/
│   │   ├── judge.py            # Test case runner
│   │   └── helpers.py
│   └── seed/                   # Database seed data
│       ├── problems.json       # 500+ curated problems
│       ├── companies.json
│       ├── topics.json
│       └── test_cases.json
│
├── infrastructure/             # GCP Infrastructure
│   ├── terraform/              # Infrastructure as Code
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── cloud_run.tf
│   │   ├── cloud_sql.tf
│   │   ├── redis.tf
│   │   ├── storage.tf
│   │   └── firebase.tf
│   ├── cloudbuild.yaml         # CI/CD pipeline
│   └── scripts/
│       ├── deploy.sh
│       ├── migrate.sh
│       └── seed.sh
│
└── data/                       # Problem data & scripts
    ├── scraper/                # Problem data collection
    │   └── collect_problems.py
    └── analysis/
        └── company_patterns.py  # Company question patterns
```

---

## 🔨 PHASE 1: Foundation (Week 1-2)

### Task 1.1: Project Setup
**Priority: 🔴 Critical | Estimated: 4 hours**

```
Actions:
1. Initialize monorepo with the folder structure above
2. Frontend: Create React + Vite + TailwindCSS project
   - Install: react-router-dom, axios, @monaco-editor/react, recharts, lucide-react, firebase
   - Configure Tailwind with custom theme (dark mode, custom colors matching our design)
   - Set up path aliases (@/components, @/hooks, etc.)
3. Backend: Create FastAPI project
   - Install: fastapi, uvicorn, sqlalchemy, asyncpg, pydantic, python-jose, httpx, redis, anthropic
   - Set up project structure with routers, models, services
4. Docker Compose for local dev:
   - postgres:15 (port 5432)
   - redis:7 (port 6379)
   - backend (port 8000)
   - frontend (port 5173)
5. Create .env.example with all required variables
6. Initialize git, create .gitignore
```

**Update PROJECT_STATUS.md when done.**

### Task 1.2: Database Design & Models
**Priority: 🔴 Critical | Estimated: 6 hours**

```sql
-- Core Tables Design

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firebase_uid VARCHAR(128) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    display_name VARCHAR(100),
    avatar_url TEXT,
    plan VARCHAR(20) DEFAULT 'free',  -- free, pro, premium
    target_company VARCHAR(50),
    experience_level VARCHAR(20),     -- beginner, intermediate, advanced
    daily_goal INT DEFAULT 3,
    streak_count INT DEFAULT 0,
    longest_streak INT DEFAULT 0,
    last_active_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Problems table
CREATE TABLE problems (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    description TEXT NOT NULL,        -- Markdown formatted
    difficulty VARCHAR(10) NOT NULL,  -- Easy, Medium, Hard
    topic_id INT REFERENCES topics(id),
    hints JSONB,                      -- Array of progressive hints
    constraints TEXT,
    examples JSONB,                   -- Array of {input, output, explanation}
    starter_code JSONB,               -- {python: "...", java: "...", javascript: "...", cpp: "..."}
    solution_code JSONB,              -- Solutions in each language
    solution_explanation TEXT,         -- AI-generated detailed explanation
    time_complexity VARCHAR(50),
    space_complexity VARCHAR(50),
    acceptance_rate DECIMAL(5,2),
    frequency_score INT DEFAULT 0,    -- How often asked overall
    tags JSONB,                       -- Additional tags
    is_premium BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Topics table
CREATE TABLE topics (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    icon VARCHAR(10),
    color VARCHAR(7),
    description TEXT,
    order_index INT
);

-- Company-Problem mapping
CREATE TABLE company_problems (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id),
    problem_id INT REFERENCES problems(id),
    frequency VARCHAR(20),            -- high, medium, low
    last_reported DATE,
    UNIQUE(company_id, problem_id)
);

-- Companies table
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url TEXT,
    color VARCHAR(7),
    description TEXT,
    interview_process TEXT,           -- Description of their interview process
    focus_topics JSONB,               -- Topics they focus on
    difficulty_level VARCHAR(20),
    tips TEXT                          -- AI-generated tips for this company
);

-- Submissions table
CREATE TABLE submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    problem_id INT REFERENCES problems(id),
    language VARCHAR(20) NOT NULL,
    code TEXT NOT NULL,
    status VARCHAR(20) NOT NULL,      -- accepted, wrong_answer, time_limit, runtime_error
    runtime_ms INT,
    memory_kb INT,
    test_cases_passed INT,
    test_cases_total INT,
    ai_review JSONB,                  -- AI code review feedback
    ai_score INT,                     -- 1-10 interview readiness score
    time_spent_seconds INT,
    hints_used INT DEFAULT 0,
    submitted_at TIMESTAMP DEFAULT NOW()
);

-- User Progress (topic-level tracking)
CREATE TABLE user_progress (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    topic_id INT REFERENCES topics(id),
    problems_attempted INT DEFAULT 0,
    problems_solved INT DEFAULT 0,
    easy_solved INT DEFAULT 0,
    medium_solved INT DEFAULT 0,
    hard_solved INT DEFAULT 0,
    mastery_score DECIMAL(5,2) DEFAULT 0,  -- 0-100
    avg_time_seconds INT,
    avg_hints_used DECIMAL(3,1),
    last_practiced TIMESTAMP,
    UNIQUE(user_id, topic_id)
);

-- Study Plans table
CREATE TABLE study_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    title VARCHAR(200),
    target_company_id INT REFERENCES companies(id),
    total_days INT,
    experience_level VARCHAR(20),
    plan_data JSONB,                  -- Full plan structure with weeks/days/tasks
    status VARCHAR(20) DEFAULT 'active',  -- active, completed, paused
    current_day INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Daily Activity log
CREATE TABLE daily_activity (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    date DATE NOT NULL,
    problems_solved INT DEFAULT 0,
    problems_attempted INT DEFAULT 0,
    time_spent_seconds INT DEFAULT 0,
    xp_earned INT DEFAULT 0,
    UNIQUE(user_id, date)
);

-- Mock Interviews
CREATE TABLE mock_interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    company_style VARCHAR(50),
    difficulty VARCHAR(10),
    topic VARCHAR(50),
    problem_id INT REFERENCES problems(id),
    duration_seconds INT,
    conversation JSONB,               -- Full AI conversation log
    feedback JSONB,                   -- AI feedback: approach, code_quality, communication
    overall_score INT,                -- 1-10
    status VARCHAR(20),               -- completed, abandoned
    created_at TIMESTAMP DEFAULT NOW()
);

-- AI Chat History
CREATE TABLE ai_chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    context_type VARCHAR(50),         -- general, problem_help, mock_interview
    context_id VARCHAR(100),          -- problem_id or mock_id if applicable
    messages JSONB,                   -- Array of {role, content, timestamp}
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

```
Actions:
1. Create all SQLAlchemy models matching the schema above
2. Create Pydantic schemas for request/response validation
3. Set up Alembic for database migrations
4. Write the initial migration
5. Create seed data script with:
   - 12 topics
   - 6 companies with full profiles
   - 500+ problems (see Task 1.3)
   - Company-problem mappings
   - Test cases for each problem
```

**Update PROJECT_STATUS.md when done.**

### Task 1.3: Problem Data Collection
**Priority: 🔴 Critical | Estimated: 8 hours**

```
We need 500+ high-quality problems. Structure:

For EACH problem, we need:
{
  "title": "Two Sum",
  "slug": "two-sum",
  "difficulty": "Easy",
  "topic": "arrays",
  "description": "Full markdown description with examples",
  "examples": [
    {"input": "nums = [2,7,11,15], target = 9", "output": "[0,1]", "explanation": "nums[0] + nums[1] = 2 + 7 = 9"}
  ],
  "constraints": ["2 <= nums.length <= 10^4", "-10^9 <= nums[i] <= 10^9"],
  "hints": [
    "Think about what data structure gives O(1) lookup",
    "Can you use a hash map to store seen values?",
    "For each number, check if target - number exists in your map"
  ],
  "starter_code": {
    "python": "def twoSum(self, nums: List[int], target: int) -> List[int]:\n    ",
    "javascript": "var twoSum = function(nums, target) {\n    \n};",
    "java": "class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        \n    }\n}",
    "cpp": "class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        \n    }\n};"
  },
  "solution_code": {
    "python": "def twoSum(self, nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        if target - num in seen:\n            return [seen[target-num], i]\n        seen[num] = i",
    ...
  },
  "solution_explanation": "Detailed AI-generated explanation...",
  "time_complexity": "O(n)",
  "space_complexity": "O(n)",
  "test_cases": [
    {"input": {"nums": [2,7,11,15], "target": 9}, "expected": [0,1]},
    {"input": {"nums": [3,2,4], "target": 6}, "expected": [1,2]},
    ...
  ],
  "companies": ["google", "amazon", "meta"],
  "tags": ["hash-map", "complement"]
}

Problem distribution target:
- Easy: 150 problems (30%)
- Medium: 250 problems (50%)
- Hard: 100 problems (20%)

Topic distribution (roughly):
- Arrays & Hashing: 60
- Two Pointers: 30
- Stack: 25
- Binary Search: 35
- Sliding Window: 25
- Linked List: 30
- Trees: 50
- Graphs: 45
- Dynamic Programming: 60
- Greedy: 25
- Backtracking: 30
- Heap/Priority Queue: 25
- Intervals: 20
- Bit Manipulation: 15
- Math: 15
- Tries: 10

Actions:
1. Create problem templates for all 500+ problems
   - Use Claude API to generate descriptions, hints, solutions, explanations
   - Ensure every problem has test cases for ALL languages
2. Map problems to companies (based on known interview data)
3. Create the seed JSON files
4. Build a seed script that loads all data into PostgreSQL
```

**Update PROJECT_STATUS.md when done.**

### Task 1.4: Authentication System
**Priority: 🔴 Critical | Estimated: 4 hours**

```
Actions:
1. Set up Firebase Auth project
2. Frontend:
   - AuthContext with login/signup/logout/Google OAuth
   - Protected route wrapper component
   - Login page (email/password + Google)
   - Signup page
   - Profile page
3. Backend:
   - Firebase Admin SDK setup
   - Auth middleware that verifies Firebase tokens
   - Auto-create user in PostgreSQL on first login
   - GET /api/me endpoint
   - PATCH /api/me for profile updates
```

**Update PROJECT_STATUS.md when done.**

---

## 🔨 PHASE 2: Core Features (Week 2-3)

### Task 2.1: Problem Bank & Code Editor
**Priority: 🔴 Critical | Estimated: 10 hours**

```
Actions:
1. Backend APIs:
   - GET /api/problems (list with filters: topic, difficulty, company, status, search)
   - GET /api/problems/:slug (full problem detail)
   - POST /api/submissions (submit code)
   - GET /api/submissions/:problem_id (user's submissions for a problem)

2. Frontend - Problem List Page:
   - Search bar with real-time filtering
   - Filter dropdowns: difficulty, topic, company, status (solved/unsolved/starred)
   - Sortable columns: id, title, difficulty, acceptance rate
   - Solved checkmark, star toggle
   - Company logo badges
   - Pagination (50 per page)

3. Frontend - Problem Solve Page (CRITICAL):
   - Split-pane layout: Problem description (left) | Code editor (right)
   - Monaco Editor integration with:
     - Language selector (Python, JavaScript, Java, C++)
     - Syntax highlighting, auto-complete
     - Multiple themes
   - Problem description with:
     - Title, difficulty badge, company tags
     - Description (rendered markdown)
     - Examples with copy button
     - Constraints
     - Hints (progressively revealed, click to show)
   - Bottom panel:
     - Test case runner with custom inputs
     - Output display
     - Submit button → sends to backend
   - Submission result:
     - Pass/fail status
     - Runtime & memory
     - Test cases breakdown
     - AI Code Review (calls AI service)

4. Code Execution (Backend):
   - Sandboxed execution using Docker containers or subprocess with timeout
   - Support Python, JavaScript, Java, C++
   - Run against test cases
   - Return: status, runtime, memory, test_cases_passed
   - Security: timeout (10s), memory limit (256MB), no network access
```

**Update PROJECT_STATUS.md when done.**

### Task 2.2: AI Tutor Integration
**Priority: 🔴 Critical | Estimated: 8 hours**

```
Actions:
1. Backend - AI Service:
   - Set up Claude API (or Gemini) client
   - Create prompt templates for:
     a. HINT: Give progressive hints without spoiling the solution
     b. EXPLAIN: Explain a concept or approach in detail
     c. CODE_REVIEW: Review submitted code for quality, efficiency, readability
     d. APPROACH: Help user think through their approach
     e. GENERAL: General coding interview advice
   - Rate limiting per user (free: 20 messages/day, pro: unlimited)

2. Backend APIs:
   - POST /api/ai/chat (send message, get AI response)
     Body: { session_id, message, context_type, context_id }
   - GET /api/ai/sessions (list user's chat sessions)
   - GET /api/ai/sessions/:id (get full chat history)

3. System Prompts (IMPORTANT — this is our secret sauce):

   HINT_PROMPT = """
   You are CrackIt AI, a coding interview tutor. The user is working on:
   Problem: {problem_title}
   Difficulty: {difficulty}
   Topic: {topic}
   
   Give a HINT, not the solution. Use the Socratic method:
   - Ask guiding questions
   - Point them toward the right data structure or pattern
   - If they've already gotten hints, give progressively more specific help
   - Never give the full solution code
   
   Previous hints given: {hint_count}
   User's current code: {user_code}
   """

   CODE_REVIEW_PROMPT = """
   You are a senior engineer interviewing a candidate. Review their code as if
   in a real interview. Score on:
   1. Correctness (does it work?)
   2. Efficiency (optimal time/space complexity?)
   3. Code Quality (readable? good variable names? clean structure?)
   4. Edge Cases (handled? mentioned?)
   5. Communication (would this code be easy to explain?)
   
   Give a score out of 10 and specific, actionable feedback.
   Problem: {problem_title}
   Expected complexity: {time_complexity}
   Their code: {user_code}
   Language: {language}
   """

4. Frontend - AI Tutor Chat:
   - Chat interface with message history
   - Quick action buttons: "Hint", "Explain Concept", "Review My Code"
   - Context awareness: if on a problem page, auto-includes problem context
   - Markdown rendering in AI responses
   - Code blocks with syntax highlighting in chat
   - Typing indicator animation
   - Session management (new chat, switch between sessions)
```

**Update PROJECT_STATUS.md when done.**

### Task 2.3: Dashboard & Analytics
**Priority: 🟡 High | Estimated: 6 hours**

```
Actions:
1. Backend APIs:
   - GET /api/analytics/overview (stats cards data)
   - GET /api/analytics/topic-mastery (radar chart data)
   - GET /api/analytics/activity (heatmap data, last 365 days)
   - GET /api/analytics/difficulty-breakdown
   - GET /api/analytics/streak
   - GET /api/analytics/recommendations (AI-picked next problems)

2. Adaptive Recommendation Engine (services/adaptive_engine.py):
   Algorithm:
   a. Calculate mastery per topic (problems_solved / total * difficulty_weight)
   b. Find weakest topics
   c. Within weak topics, find appropriate difficulty:
      - If mastery < 30%: serve Easy
      - If mastery 30-60%: serve Medium
      - If mastery > 60%: serve Hard
   d. Prioritize problems from target company
   e. Factor in recency (don't repeat recently solved topics)
   f. Return top 5-10 recommended problems

3. Frontend Dashboard:
   - Stats cards: Problems Solved, Current Streak, Accuracy, Global Rank
   - Topic Mastery radar chart (using recharts)
   - Difficulty breakdown with progress bars
   - 30-day activity heatmap (GitHub-style)
   - AI Recommendations section
   - Recent submissions list
   - Study plan progress (if active)
```

**Update PROJECT_STATUS.md when done.**

### Task 2.4: Company Prep Module
**Priority: 🟡 High | Estimated: 5 hours**

```
Actions:
1. Backend APIs:
   - GET /api/companies (list all with problem counts)
   - GET /api/companies/:slug (full detail with problems, AI intel)
   - GET /api/companies/:slug/problems (problems for this company)
   - GET /api/companies/:slug/intel (AI-generated interview intelligence)

2. Company Intel Data (store in companies table):
   For each company, store:
   - Interview process description (rounds, format, timeline)
   - Top focus topics with frequency
   - Difficulty distribution of their questions
   - Common patterns they test
   - Tips from successful candidates
   - Behavioral themes (for Amazon: Leadership Principles)

3. Frontend:
   - Company grid with cards showing logo, name, difficulty, problem count, progress
   - Company detail page:
     - AI Interview Intel section
     - Interview process timeline
     - Topic focus breakdown (bar chart)
     - Company-tagged problems list
     - "Start Prep" button → generates a study plan for this company
```

**Update PROJECT_STATUS.md when done.**

### Task 2.5: AI Study Plan Generator
**Priority: 🟡 High | Estimated: 6 hours**

```
Actions:
1. Backend:
   - POST /api/study-plans/generate
     Body: { target_company, days_available, experience_level }
     Logic:
       a. Get company's focus topics
       b. Assess user's current mastery per topic
       c. Use AI to generate a day-by-day plan:
          - Week structure with themes
          - Daily problem sets (3-5 problems)
          - Review days every 5th day
          - Mock interview sessions
          - Gradually increasing difficulty
       d. Store plan in database
       e. Return full plan
   
   - GET /api/study-plans (list user's plans)
   - GET /api/study-plans/:id (get plan details)
   - PATCH /api/study-plans/:id/progress (update current day, mark tasks done)

2. Frontend:
   - Plan generator form: company, days, level
   - Generated plan display:
     - Timeline view with weeks
     - Daily task cards with checkboxes
     - Progress percentage
     - "Today's Tasks" highlight
     - Ability to adjust/regenerate
```

**Update PROJECT_STATUS.md when done.**

---

## 🔨 PHASE 3: Advanced Features (Week 3-4)

### Task 3.1: AI Mock Interview System
**Priority: 🟡 High | Estimated: 8 hours**

```
Actions:
1. Backend:
   - POST /api/mock/start (create new mock interview session)
   - POST /api/mock/:id/message (send message/code, get AI response)
   - POST /api/mock/:id/submit (submit final solution)
   - POST /api/mock/:id/end (end interview, get feedback)
   
   AI Mock Interview Flow:
   a. Select random problem matching config (company, difficulty, topic)
   b. AI introduces itself as interviewer, presents problem
   c. User discusses approach → AI asks follow-up questions
   d. User codes solution → AI gives hints if stuck (like real interviewer)
   e. User submits → AI runs tests + gives detailed feedback
   f. Feedback includes: approach score, code quality, communication, time management

2. Frontend:
   - Setup page: select company style, difficulty, topic
   - Interview page:
     - Split: Chat (left) + Code Editor (right)
     - Timer (45 min countdown)
     - Problem appears through AI chat
     - User can type messages and code
     - AI responds contextually
   - Feedback page:
     - Overall score (1-10)
     - Category scores: Approach, Code Quality, Communication, Problem Solving
     - Detailed AI feedback
     - Solution walkthrough
     - "Areas to Improve" section
```

**Update PROJECT_STATUS.md when done.**

### Task 3.2: Payment Integration
**Priority: 🟡 High | Estimated: 5 hours**

```
Actions:
1. Set up Razorpay (India) + Stripe (International)
2. Backend:
   - POST /api/payments/create-order (Razorpay order)
   - POST /api/payments/create-checkout (Stripe checkout session)
   - POST /api/payments/webhook (handle payment confirmations)
   - Upgrade user plan on successful payment
3. Frontend:
   - Pricing page with plan comparison
   - Upgrade modal with payment flow
   - Plan badges throughout the app
   - Feature gating (free users see "Upgrade to Pro" on locked features)
```

**Update PROJECT_STATUS.md when done.**

### Task 3.3: Landing Page
**Priority: 🟡 High | Estimated: 4 hours**

```
Actions:
1. Create a stunning landing page with:
   - Hero section: headline, subheadline, CTA, animated code snippet
   - Features grid: 6 key features with icons
   - Company logos section: "Prepare for top companies"
   - How it works: 3-step flow
   - Pricing section with plan comparison
   - Testimonials (placeholder for now)
   - FAQ accordion
   - Footer with links
2. SEO: meta tags, OG tags, structured data
3. Performance: lazy loading, optimized images
```

**Update PROJECT_STATUS.md when done.**

---

## 🔨 PHASE 4: Deploy & Polish (Week 4)

### Task 4.1: GCP Deployment
**Priority: 🔴 Critical | Estimated: 6 hours**

```
Actions:
1. Set up GCP project "crackit-ai"
2. Enable APIs: Cloud Run, Cloud SQL, Cloud Build, Cloud Storage, Secret Manager
3. Create Cloud SQL PostgreSQL instance
4. Create Memorystore Redis instance
5. Backend:
   - Create Dockerfile (multi-stage build)
   - Deploy to Cloud Run
   - Set environment variables via Secret Manager
   - Configure custom domain
6. Frontend:
   - Build production bundle
   - Deploy to Firebase Hosting
   - Configure custom domain
7. Set up Cloud Build CI/CD:
   - On push to main → build & deploy backend to Cloud Run
   - On push to main → build & deploy frontend to Firebase
8. Set up Cloud Monitoring alerts
9. SSL certificates (managed by GCP)
```

**Update PROJECT_STATUS.md when done.**

### Task 4.2: Testing & Quality
**Priority: 🟡 High | Estimated: 4 hours**

```
Actions:
1. Backend tests: pytest
   - Auth middleware tests
   - Problem CRUD tests
   - Submission tests
   - AI service mock tests
2. Frontend tests: vitest + testing-library
   - Component render tests
   - User flow tests
3. Load testing with locust (simulate 100 concurrent users)
4. Security audit:
   - SQL injection prevention (SQLAlchemy handles this)
   - XSS prevention
   - Rate limiting on AI endpoints
   - Input validation on all endpoints
```

**Update PROJECT_STATUS.md when done.**

---

## ⚠️ IMPORTANT RULES FOR CLAUDE

1. **ALWAYS read PROJECT_STATUS.md before starting ANY work**
2. **ALWAYS update PROJECT_STATUS.md after completing ANY task**
3. **Never skip tasks** — they're ordered by dependency
4. **Use proper error handling** everywhere (try/catch, HTTP error codes, user-friendly messages)
5. **Write clean, commented code** — this is production software
6. **Follow the exact folder structure** defined above
7. **Use environment variables** for ALL secrets and configuration
8. **Log important actions** (user submissions, AI calls, errors)
9. **Mobile-responsive** — all frontend components must work on mobile
10. **Accessibility** — use semantic HTML, ARIA labels, keyboard navigation

---

## 🔑 Environment Variables Needed

```env
# Backend
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/crackit
REDIS_URL=redis://host:6379
ANTHROPIC_API_KEY=sk-ant-xxxxx
GOOGLE_AI_API_KEY=xxxxx           # Gemini fallback
FIREBASE_PROJECT_ID=crackit-ai
FIREBASE_PRIVATE_KEY=xxxxx
RAZORPAY_KEY_ID=xxxxx
RAZORPAY_KEY_SECRET=xxxxx
STRIPE_SECRET_KEY=xxxxx
STRIPE_WEBHOOK_SECRET=xxxxx
CORS_ORIGINS=https://crackit.ai,http://localhost:5173

# Frontend
VITE_API_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=xxxxx
VITE_FIREBASE_AUTH_DOMAIN=crackit-ai.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=crackit-ai
```

---

## 📏 Definition of Done

A task is DONE when:
- ✅ Code is written and working
- ✅ No console errors or warnings
- ✅ API endpoints return proper error codes
- ✅ Frontend is responsive (mobile + desktop)
- ✅ PROJECT_STATUS.md is updated
- ✅ Any new env vars are added to .env.example

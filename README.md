# SkillBridge AI

**Tagline:** *Learn Skills. Build Experience. Get Hired.*

SkillBridge AI is a full-stack AI-powered career development, practical project, and job-matching platform connecting students, employers, and administrators in one integrated web application.

---

## Architecture Overview

```text
skillbridge-ai/
├── .env.example                 # Environment configuration template
├── README.md                    # Documentation & local setup guide
├── backend/
│   ├── requirements.txt         # Python dependencies
│   ├── skillbridge.db           # Auto-created SQLite database on startup
│   ├── uploads/                 # Validated student project deliverable uploads
│   └── app/
│       ├── main.py              # FastAPI entrypoint, CORS, static uploads, lifespan seed
│       ├── config.py            # Environment settings (no keys exposed to frontend)
│       ├── database.py          # SQLAlchemy engine & session management
│       ├── models.py            # 17 SQLAlchemy ORM tables
│       ├── schemas.py           # Pydantic v2 validation schemas
│       ├── security.py          # bcrypt password hashing, JWT tokens, RBAC guards
│       ├── seed.py              # Seeding: 10 students, 5 employers, 15 jobs, 10 courses, 12 projects, 24+ Qs
│       ├── services/
│       │   ├── ai_service.py    # External OpenAI-compatible AI + deterministic demo-mode engine
│       │   └── matching_service.py # Transparent 5-factor job compatibility scorer
│       └── routers/
│           ├── auth.py          # Registration, Login, Profile, Notifications
│           ├── student.py       # Dashboard, Assessment, Projects, Jobs, Resume, Interview, Courses
│           ├── employer.py      # Company Profile, Job Posting, Candidate Search, Shortlisting
│           ├── admin.py         # Analytics, User/Course/Project/Job/Ticket Management
│           └── public.py        # Public catalogs, Career Success Transparency, Support & AI Helpdesk
└── frontend/
    ├── package.json             # React 18, TypeScript, Tailwind CSS, Framer Motion, Recharts, jsPDF
    ├── vite.config.ts           # Vite dev server + /api proxy to FastAPI
    └── src/
        ├── components/          # Logo, Navbar, DashboardLayout, ProtectedRoute
        ├── context/             # AuthContext, ThemeContext (light/dark mode)
        ├── services/api.ts      # Typed REST API client
        └── pages/
            ├── LandingPage.tsx
            ├── AuthPage.tsx
            ├── student/         # StudentDashboard, SkillAssessment, Projects, Jobs, Resume, Interview, Learning, CareerProgress
            ├── employer/        # EmployerDashboard
            ├── admin/           # AdminDashboard
            └── shared/          # SupportCenterPage, CareerSuccessPage, PublicCatalogPage
```

---

## Core Modules & Features

1. **AI Skill Assessment**: 2-step intake + 18-question diagnostic across Programming, Web Development, Database Management, Communication, Problem Solving, and Logical Reasoning with Recharts Radar/Bar analytics and personalized roadmap.
2. **Practical Project Recommendation Hub**: 12 curated Beginner, Intermediate, and Advanced projects with step-by-step checklists, progress tracking, file uploads (`.zip`, `.pdf`, `.png`, `.py`, etc.), submission workflow, and a digital portfolio.
3. **Smart AI Job Matching**: Transparent compatibility score calculated as **50% Skills + 20% Education + 15% Experience + 10% Projects + 5% Location**, showing matching vs. missing skills, explanation, next action, save/apply, and status tracking.
4. **AI Resume Builder**: Editable profile/projects/experience, 3 templates (`modern`, `executive`, `minimal`), AI summary & ATS quality audit, and client-side PDF export.
5. **Interview Preparation Hub**: Technical, HR, Aptitude, and Coding questions across 6 categories with Practice and Mock Simulation modes.
6. **Affordable Learning Hub**: Free foundational tracks and transparent low-cost advanced courses with video placeholders, reading guides, quizzes, and demo completion certificates.
7. **Employer & Admin Dashboards**: Post jobs, search candidates by skills, inspect student portfolios, shortlist/offer candidates, review project submissions, manage support tickets, and view analytics.
8. **Transparent Career Success Dashboard & Support Centre**: Explicitly separates live registered users from sample demonstration records, plus FAQs, AI Support Assistant, and ticket tracking.

---

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@skillbridge.ai` | `Student@123` |
| **Employer** | `employer@skillbridge.ai` | `Employer@123` |
| **Administrator** | `admin@skillbridge.ai` | `Admin@123` |

*(One-click demo sign-in buttons are also available on the Login page.)*

---

## Running Locally

### 1. Backend (FastAPI + SQLite)

```bash
cd skillbridge-ai/backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Or macOS/Linux: source .venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

- API docs: `http://localhost:8000/docs`
- SQLite database (`skillbridge.db`) is automatically created and seeded with demonstration data on startup.
- Optional: copy `.env.example` to `.env` and set `AI_API_KEY` for live LLM-generated summaries. Without `AI_API_KEY`, the built-in deterministic demo intelligence engine runs automatically.

### 2. Frontend (React + Vite + TypeScript)

```bash
cd skillbridge-ai/frontend
npm install
npm run dev
```

- Open `http://localhost:5173` in your browser.

---

## Prototype Transparency Note

All pre-seeded students, partner companies, job listings, course prices, and placement metrics are **illustrative demonstration records**. No job listing guarantees employment, and the Transparent Career Success Dashboard separates live registered accounts from seeded demo entries.

---

## Deploying to Production

### Option A: Single-Container Deployment (Docker / Render / Railway)
The included `Dockerfile` and `render.yaml` build the React frontend and serve it directly from FastAPI on `$PORT` (default `8000`):
```bash
docker build -t skillbridge-ai .
docker run -p 8000:8000 -e SECRET_KEY="your-production-secret" skillbridge-ai
```

### Option B: Split Deployment (Vercel Frontend + Render/Railway Backend)
1. **Backend**: Deploy `backend/` with start command `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT`, setting `SECRET_KEY` and `CORS_ORIGINS=https://your-frontend.vercel.app`.
2. **Frontend**: Deploy `frontend/` to Vercel (uses `frontend/vercel.json` for SPA routing) with `VITE_API_URL=https://your-backend-url/api`.

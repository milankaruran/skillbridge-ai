import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import Base, SessionLocal, engine
from .migrations import run_migrations
from .routers import admin, auth, employer, public, student, swap, teams
from .seed import seed_course_videos, seed_database, seed_marketplace_and_teams, seed_module_quizzes


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    run_migrations(engine)
    db = SessionLocal()
    try:
        seed_database(db)
        seed_marketplace_and_teams(db)
        seed_course_videos(db)
        seed_module_quizzes(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="SkillBridge AI API",
    description="AI-Powered Learning, Skill Development & Career Placement Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

app.include_router(auth.router)
app.include_router(student.router)
app.include_router(employer.router)
app.include_router(admin.router)
app.include_router(public.router)
app.include_router(swap.router)
app.include_router(teams.router)


_static_dir = Path(__file__).resolve().parent.parent / "static"
if not _static_dir.exists() and os.getenv("SERVE_FRONTEND", "").lower() == "true":
    _dist = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
    if _dist.exists():
        _static_dir = _dist

if _static_dir.exists() and (_static_dir / "index.html").exists():
    assets_dir = _static_dir / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("uploads/"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = _static_dir / full_path
        if full_path and candidate.exists() and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(_static_dir / "index.html"))
else:
    @app.get("/")
    def root():
        return {"name": "SkillBridge AI API", "docs": "/docs", "health": "/api/public/health"}

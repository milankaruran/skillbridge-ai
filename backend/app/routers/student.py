import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import (
    AssessmentQuestion,
    AssessmentResult,
    Course,
    Enrollment,
    InterviewQuestion,
    InterviewSession,
    Job,
    JobApplication,
    ModuleQuiz,
    ModuleQuizAttempt,
    Notification,
    Project,
    ProjectSubmission,
    Resume,
    SkillAssessment,
    StudentProfile,
    User,
)
from ..schemas import (
    AssessmentStartRequest,
    AssessmentSubmitRequest,
    InterviewSubmitRequest,
    JobApplyRequest,
    ProjectProgressUpdate,
    ResumeUpsertRequest,
    ModuleQuizSubmitRequest,
    VideoProgressUpdateRequest,
)
from ..security import require_role
from ..services.quiz_service import (
    generate_quiz_from_content,
    sanitize_course_modules_for_student,
    sanitize_quiz_for_student,
)
from ..services.ai_service import (
    generate_assessment_summary,
    generate_resume_summary_and_analysis,
    is_external_ai_configured,
)
from ..services.matching_service import compute_job_match

router = APIRouter(prefix="/api/student", tags=["Student Platform"])

ALLOWED_UPLOAD_EXTENSIONS = {".zip", ".pdf", ".png", ".jpg", ".jpeg", ".txt", ".md", ".py", ".js", ".ts"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


def _get_student_profile(user: User, db: Session) -> StudentProfile:
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not sp:
        sp = StudentProfile(user_id=user.id)
        db.add(sp)
        db.commit()
        db.refresh(sp)
    return sp


@router.get("/dashboard")
def student_dashboard(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    sp = _get_student_profile(current_user, db)
    latest_result = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == current_user.id)
        .order_by(AssessmentResult.created_at.desc())
        .first()
    )
    enrollments = db.query(Enrollment).filter(Enrollment.user_id == current_user.id).all()
    submissions = db.query(ProjectSubmission).filter(ProjectSubmission.user_id == current_user.id).all()
    applications = db.query(JobApplication).filter(JobApplication.student_id == current_user.id).all()

    avg_learning_progress = (
        round(sum(e.progress_percent for e in enrollments) / len(enrollments)) if enrollments else 0
    )

    # Top recommended courses
    all_courses = db.query(Course).all()
    rec_course_ids = latest_result.recommended_courses if latest_result and latest_result.recommended_courses else []
    rec_courses = [c for c in all_courses if c.id in rec_course_ids][:3]
    if len(rec_courses) < 3:
        for c in all_courses:
            if c not in rec_courses:
                rec_courses.append(c)
            if len(rec_courses) == 3:
                break

    # Top recommended projects
    all_projects = db.query(Project).all()
    rec_proj_ids = latest_result.recommended_projects if latest_result and latest_result.recommended_projects else []
    rec_projects = [p for p in all_projects if p.id in rec_proj_ids][:3]
    if len(rec_projects) < 3:
        for p in all_projects:
            if p not in rec_projects:
                rec_projects.append(p)
            if len(rec_projects) == 3:
                break

    # Top matching jobs
    completed_proj_skills: List[str] = []
    for sub in submissions:
        if sub.progress_percent >= 50 and sub.project:
            completed_proj_skills.extend(sub.project.required_skills or [])

    jobs = db.query(Job).filter(Job.is_active == True).all()
    matched_jobs = []
    for job in jobs:
        match = compute_job_match(
            sp.technical_skills or [],
            sp.education or "",
            sp.experience_level or "Beginner",
            sp.preferred_location or "",
            completed_proj_skills,
            job.required_skills or [],
            job.education_requirement or "",
            job.experience_requirement or "",
            job.location or "",
            job.title,
        )
        matched_jobs.append(
            {
                "id": job.id,
                "title": job.title,
                "company_name": job.company_name,
                "location": job.location,
                "employment_type": job.employment_type,
                "match_score": match["match_score"],
                "matching_skills": match["matching_skills"],
                "missing_skills": match["missing_skills"],
                "is_demo": job.is_demo,
            }
        )
    matched_jobs.sort(key=lambda x: x["match_score"], reverse=True)

    # Dynamic upcoming tasks
    upcoming_tasks = []
    if not latest_result:
        upcoming_tasks.append({"title": "Complete your first AI Skill Assessment", "link": "/assessment", "priority": "High"})
    in_prog_proj = [s for s in submissions if s.status == "in_progress"]
    if in_prog_proj:
        p = in_prog_proj[0]
        upcoming_tasks.append(
            {
                "title": f"Continue '{p.project.title}' ({p.progress_percent}% done)",
                "link": "/projects",
                "priority": "Medium",
            }
        )
    else:
        upcoming_tasks.append({"title": "Start a recommended Practical Project", "link": "/projects", "priority": "Medium"})

    in_prog_course = [e for e in enrollments if not e.completed]
    if in_prog_course:
        c = in_prog_course[0]
        upcoming_tasks.append(
            {
                "title": f"Finish '{c.course.title}' ({c.progress_percent}% complete)",
                "link": "/learning",
                "priority": "Medium",
            }
        )
    upcoming_tasks.append({"title": "Practice a 4-question Mock Interview", "link": "/interview", "priority": "Normal"})

    return {
        "welcome_name": current_user.full_name,
        "profile_completion": sp.profile_completion,
        "skill_level": sp.skill_level,
        "career_readiness_score": sp.career_readiness_score,
        "learning_progress": avg_learning_progress,
        "courses_enrolled": len(enrollments),
        "courses_completed": sum(1 for e in enrollments if e.completed),
        "projects_completed": sum(1 for s in submissions if s.status in ("submitted", "reviewed")),
        "projects_in_progress": sum(1 for s in submissions if s.status == "in_progress"),
        "jobs_applied": sum(1 for a in applications if a.status != "saved"),
        "latest_assessment": {
            "overall_score": latest_result.overall_score,
            "category_scores": latest_result.category_scores,
            "ai_summary": latest_result.ai_summary,
            "created_at": latest_result.created_at.isoformat() if latest_result.created_at else None,
        }
        if latest_result
        else None,
        "recommended_courses": [
            {
                "id": c.id,
                "title": c.title,
                "category": c.category,
                "level": c.level,
                "duration": c.duration,
                "is_free": c.is_free,
                "price": c.price,
            }
            for c in rec_courses
        ],
        "recommended_projects": [
            {
                "id": p.id,
                "title": p.title,
                "level": p.level,
                "category": p.category,
                "estimated_duration": p.estimated_duration,
                "required_skills": p.required_skills,
            }
            for p in rec_projects
        ],
        "top_job_matches": matched_jobs[:3],
        "upcoming_tasks": upcoming_tasks,
        "ai_mode": "external" if is_external_ai_configured() else "demo_intelligence",
    }


# ---------------------------------------------------------
# 1. AI SKILL ASSESSMENT
# ---------------------------------------------------------
@router.post("/assessment/start")
def start_assessment(
    payload: AssessmentStartRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    sp = _get_student_profile(current_user, db)
    current_user.full_name = payload.name.strip()
    sp.education = payload.education
    sp.department = payload.department
    sp.current_year = payload.current_year
    sp.technical_skills = payload.technical_skills
    sp.career_interests = payload.career_interests
    sp.experience_level = payload.experience_level
    sp.preferred_job_role = payload.preferred_job_role
    sp.profile_completion = 90

    assessment = SkillAssessment(
        user_id=current_user.id,
        profile_snapshot=payload.model_dump(),
        status="in_progress",
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)

    questions = db.query(AssessmentQuestion).order_by(AssessmentQuestion.category, AssessmentQuestion.id).all()
    # Select 3 questions per category (18 questions total) for a crisp, thorough interactive test
    by_cat = {}
    for q in questions:
        by_cat.setdefault(q.category, []).append(q)
    selected = []
    for cat in ["Programming", "Web Development", "Database Management", "Communication", "Problem Solving", "Logical Reasoning"]:
        for q in by_cat.get(cat, [])[:3]:
            selected.append(
                {
                    "id": q.id,
                    "category": q.category,
                    "difficulty": q.difficulty,
                    "question_text": q.question_text,
                    "options": q.options,
                    "skill_tag": q.skill_tag,
                }
            )

    return {"assessment_id": assessment.id, "questions": selected}


@router.post("/assessment/submit")
async def submit_assessment(
    payload: AssessmentSubmitRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    assessment = (
        db.query(SkillAssessment)
        .filter(SkillAssessment.id == payload.assessment_id, SkillAssessment.user_id == current_user.id)
        .first()
    )
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment session not found.")

    questions_map = {q.id: q for q in db.query(AssessmentQuestion).all()}
    cat_totals = {}
    cat_correct = {}
    detailed_review = []

    for ans in payload.answers:
        q = questions_map.get(ans.question_id)
        if not q:
            continue
        cat_totals[q.category] = cat_totals.get(q.category, 0) + 1
        is_correct = ans.selected_option == q.correct_option
        if is_correct:
            cat_correct[q.category] = cat_correct.get(q.category, 0) + 1
        detailed_review.append(
            {
                "question_id": q.id,
                "category": q.category,
                "question_text": q.question_text,
                "selected_option": ans.selected_option,
                "correct_option": q.correct_option,
                "is_correct": is_correct,
                "explanation": q.explanation,
            }
        )

    category_scores = {}
    for cat in ["Programming", "Web Development", "Database Management", "Communication", "Problem Solving", "Logical Reasoning"]:
        tot = cat_totals.get(cat, 0)
        corr = cat_correct.get(cat, 0)
        category_scores[cat] = round((corr / tot) * 100) if tot > 0 else 50

    overall_score = round(sum(category_scores.values()) / len(category_scores)) if category_scores else 0

    sorted_cats = sorted(category_scores.items(), key=lambda x: x[1], reverse=True)
    strengths = [f"{cat} ({score}%)" for cat, score in sorted_cats[:3] if score >= 60]
    weaknesses = [f"{cat} ({score}%)" for cat, score in reversed(sorted_cats) if score < 75][:3]

    sp = _get_student_profile(current_user, db)
    student_skills_lower = {s.lower() for s in (sp.technical_skills or [])}
    preferred_role = (assessment.profile_snapshot or {}).get("preferred_job_role") or sp.preferred_job_role or "Full-Stack Developer"

    # Determine role-relevant missing skills
    role_skill_targets = {
        "full-stack": ["React", "TypeScript", "FastAPI", "SQL", "REST APIs", "Git"],
        "web": ["HTML", "CSS", "JavaScript", "React", "API Integration", "Git"],
        "python": ["Python", "FastAPI", "SQL", "REST APIs", "Git", "Testing"],
        "data": ["Python", "SQL", "Pandas", "Scikit-Learn", "Data Visualization"],
        "ai": ["Python", "Scikit-Learn", "FastAPI", "AI Engineering", "SQL"],
    }
    target_skills = ["Python", "JavaScript", "React", "SQL", "REST APIs", "Git"]
    role_lower = preferred_role.lower()
    for key, skills in role_skill_targets.items():
        if key in role_lower:
            target_skills = skills
            break

    missing_skills = [s for s in target_skills if s.lower() not in student_skills_lower]

    # Recommend courses based on weaknesses & missing skills
    courses = db.query(Course).all()
    scored_courses = []
    for c in courses:
        score = 0
        for ms in missing_skills:
            if any(ms.lower() in sk.lower() for sk in (c.skills_taught or [])):
                score += 2
        for wk in weaknesses:
            if c.category.lower().split()[0] in wk.lower():
                score += 2
        if c.is_free:
            score += 1
        scored_courses.append((score, c.id))
    scored_courses.sort(reverse=True)
    rec_course_ids = [cid for _, cid in scored_courses[:3]]

    # Recommend projects matching skill tier
    target_level = "beginner" if overall_score < 55 else "intermediate" if overall_score < 80 else "advanced"
    projects = db.query(Project).all()
    rec_proj_ids = [p.id for p in projects if p.level == target_level][:3]

    # Suggested career paths
    suggested_paths = [preferred_role]
    if category_scores.get("Web Development", 0) >= 65:
        suggested_paths.append("Junior Web Developer")
    if category_scores.get("Programming", 0) >= 65:
        suggested_paths.append("Junior Python / Backend Developer")
    if category_scores.get("Database Management", 0) >= 65:
        suggested_paths.append("Associate Data & SQL Analyst")
    suggested_paths = list(dict.fromkeys(suggested_paths))[:3]

    ai_summary = await generate_assessment_summary(
        current_user.full_name,
        preferred_role,
        overall_score,
        category_scores,
        strengths,
        weaknesses,
        missing_skills,
    )

    assessment.status = "completed"
    assessment.completed_at = datetime.now(timezone.utc)

    # Update student profile readiness
    sp.career_readiness_score = max(sp.career_readiness_score or 50, overall_score)
    sp.skill_level = "Job-Ready" if overall_score >= 80 else "Intermediate" if overall_score >= 60 else "Developing"

    existing_res = db.query(AssessmentResult).filter(AssessmentResult.assessment_id == assessment.id).first()
    if existing_res:
        db.delete(existing_res)
        db.flush()

    result = AssessmentResult(
        assessment_id=assessment.id,
        user_id=current_user.id,
        overall_score=overall_score,
        category_scores=category_scores,
        strengths=strengths,
        weaknesses=weaknesses,
        missing_skills=missing_skills,
        recommended_courses=rec_course_ids,
        recommended_projects=rec_proj_ids,
        suggested_career_paths=suggested_paths,
        ai_summary=ai_summary,
    )
    db.add(result)
    db.commit()
    db.refresh(result)

    rec_courses_full = [
        {"id": c.id, "title": c.title, "category": c.category, "level": c.level, "is_free": c.is_free, "price": c.price}
        for c in courses
        if c.id in rec_course_ids
    ]
    rec_projects_full = [
        {"id": p.id, "title": p.title, "level": p.level, "estimated_duration": p.estimated_duration, "required_skills": p.required_skills}
        for p in projects
        if p.id in rec_proj_ids
    ]

    return {
        "result_id": result.id,
        "overall_score": result.overall_score,
        "category_scores": result.category_scores,
        "strengths": result.strengths,
        "weaknesses": result.weaknesses,
        "missing_skills": result.missing_skills,
        "recommended_courses": rec_courses_full,
        "recommended_projects": rec_projects_full,
        "suggested_career_paths": result.suggested_career_paths,
        "ai_summary": result.ai_summary,
        "review": detailed_review,
    }


@router.get("/assessment/history")
def assessment_history(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    results = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == current_user.id)
        .order_by(AssessmentResult.created_at.desc())
        .all()
    )
    courses_map = {c.id: c for c in db.query(Course).all()}
    projects_map = {p.id: p for p in db.query(Project).all()}
    output = []
    for r in results:
        output.append(
            {
                "id": r.id,
                "overall_score": r.overall_score,
                "category_scores": r.category_scores,
                "strengths": r.strengths,
                "weaknesses": r.weaknesses,
                "missing_skills": r.missing_skills,
                "recommended_courses": [
                    {"id": courses_map[cid].id, "title": courses_map[cid].title, "level": courses_map[cid].level, "is_free": courses_map[cid].is_free}
                    for cid in (r.recommended_courses or [])
                    if cid in courses_map
                ],
                "recommended_projects": [
                    {"id": projects_map[pid].id, "title": projects_map[pid].title, "level": projects_map[pid].level}
                    for pid in (r.recommended_projects or [])
                    if pid in projects_map
                ],
                "suggested_career_paths": r.suggested_career_paths,
                "ai_summary": r.ai_summary,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
        )
    return output


# ---------------------------------------------------------
# 2. PRACTICAL PROJECT RECOMMENDATION HUB
# ---------------------------------------------------------
@router.get("/projects")
def list_projects(
    level: Optional[str] = None,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    sp = _get_student_profile(current_user, db)
    latest_res = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == current_user.id)
        .order_by(AssessmentResult.created_at.desc())
        .first()
    )
    query = db.query(Project)
    if level and level != "all":
        query = query.filter(Project.level == level.lower())
    projects = query.all()

    subs_map = {
        s.project_id: s
        for s in db.query(ProjectSubmission).filter(ProjectSubmission.user_id == current_user.id).all()
    }
    rec_ids = set(latest_res.recommended_projects or []) if latest_res else set()
    stu_skills = {s.lower() for s in (sp.technical_skills or [])}

    items = []
    for p in projects:
        sub = subs_map.get(p.id)
        req_lower = {s.lower() for s in (p.required_skills or [])}
        overlap = len(stu_skills & req_lower)
        is_recommended = p.id in rec_ids or (
            sp.experience_level.lower() == p.level.lower() and overlap >= 1
        )
        items.append(
            {
                "id": p.id,
                "title": p.title,
                "level": p.level,
                "category": p.category,
                "description": p.description,
                "required_skills": p.required_skills or [],
                "estimated_duration": p.estimated_duration,
                "learning_objectives": p.learning_objectives or [],
                "steps": p.steps or [],
                "is_recommended": is_recommended,
                "submission": {
                    "id": sub.id,
                    "status": sub.status,
                    "progress_percent": sub.progress_percent,
                    "completed_steps": sub.completed_steps or [],
                    "repo_url": sub.repo_url or "",
                    "live_url": sub.live_url or "",
                    "notes": sub.notes or "",
                    "file_name": sub.file_name,
                    "admin_feedback": sub.admin_feedback,
                    "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
                }
                if sub
                else None,
            }
        )
    return items


@router.post("/projects/{project_id}/start")
def start_project(
    project_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    existing = (
        db.query(ProjectSubmission)
        .filter(ProjectSubmission.user_id == current_user.id, ProjectSubmission.project_id == project_id)
        .first()
    )
    if existing:
        return {"id": existing.id, "status": existing.status, "progress_percent": existing.progress_percent}

    sub = ProjectSubmission(
        user_id=current_user.id,
        project_id=project_id,
        status="in_progress",
        progress_percent=0,
        completed_steps=[],
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return {"id": sub.id, "status": sub.status, "progress_percent": sub.progress_percent}


@router.put("/projects/{project_id}/progress")
def update_project_progress(
    project_id: int,
    payload: ProjectProgressUpdate,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    sub = (
        db.query(ProjectSubmission)
        .filter(ProjectSubmission.user_id == current_user.id, ProjectSubmission.project_id == project_id)
        .first()
    )
    if not sub:
        sub = ProjectSubmission(user_id=current_user.id, project_id=project_id)
        db.add(sub)

    total_steps = max(len(project.steps or []), 1)
    valid_steps = sorted({idx for idx in payload.completed_steps if 0 <= idx < total_steps})
    sub.completed_steps = valid_steps
    sub.progress_percent = round((len(valid_steps) / total_steps) * 100)
    sub.repo_url = payload.repo_url or ""
    sub.live_url = payload.live_url or ""
    sub.notes = payload.notes or ""

    if payload.submit:
        sub.status = "submitted"
        sub.progress_percent = 100
        sub.submitted_at = datetime.now(timezone.utc)
        # Boost student readiness score upon project completion
        sp = _get_student_profile(current_user, db)
        sp.career_readiness_score = min(98, (sp.career_readiness_score or 50) + 4)

    db.commit()
    db.refresh(sub)
    return {
        "id": sub.id,
        "status": sub.status,
        "progress_percent": sub.progress_percent,
        "completed_steps": sub.completed_steps,
        "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
    }


@router.post("/projects/{project_id}/upload")
async def upload_project_file(
    project_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    original_name = Path(file.filename or "deliverable.txt").name
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_UPLOAD_EXTENSIONS))}",
        )

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="File exceeds 5 MB upload limit.")

    safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", original_name)
    stored_name = f"u{current_user.id}_p{project_id}_{uuid.uuid4().hex[:8]}_{safe_name}"
    dest_path = settings.UPLOAD_DIR / stored_name
    dest_path.write_bytes(content)

    sub = (
        db.query(ProjectSubmission)
        .filter(ProjectSubmission.user_id == current_user.id, ProjectSubmission.project_id == project_id)
        .first()
    )
    if not sub:
        sub = ProjectSubmission(user_id=current_user.id, project_id=project_id, status="in_progress")
        db.add(sub)

    sub.file_name = original_name
    sub.file_path = f"/uploads/{stored_name}"
    db.commit()
    db.refresh(sub)

    return {"file_name": sub.file_name, "file_path": sub.file_path}


# ---------------------------------------------------------
# 3. SMART AI JOB MATCHING & APPLICATIONS
# ---------------------------------------------------------
@router.get("/jobs")
def get_matched_jobs(
    search: Optional[str] = None,
    employment_type: Optional[str] = None,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    sp = _get_student_profile(current_user, db)
    submissions = db.query(ProjectSubmission).filter(ProjectSubmission.user_id == current_user.id).all()
    completed_proj_skills: List[str] = []
    for sub in submissions:
        if sub.progress_percent >= 50 and sub.project:
            completed_proj_skills.extend(sub.project.required_skills or [])

    apps_map = {
        a.job_id: a
        for a in db.query(JobApplication).filter(JobApplication.student_id == current_user.id).all()
    }

    query = db.query(Job).filter(Job.is_active == True)
    if employment_type and employment_type != "all":
        query = query.filter(Job.employment_type == employment_type)

    jobs = query.all()
    results = []
    search_lower = (search or "").strip().lower()

    for job in jobs:
        if search_lower:
            haystack = f"{job.title} {job.company_name} {job.location} {' '.join(job.required_skills or [])}".lower()
            if search_lower not in haystack:
                continue

        match = compute_job_match(
            sp.technical_skills or [],
            sp.education or "",
            sp.experience_level or "Beginner",
            sp.preferred_location or "",
            completed_proj_skills,
            job.required_skills or [],
            job.education_requirement or "",
            job.experience_requirement or "",
            job.location or "",
            job.title,
        )
        app = apps_map.get(job.id)
        results.append(
            {
                "id": job.id,
                "company_name": job.company_name,
                "title": job.title,
                "required_skills": job.required_skills or [],
                "education_requirement": job.education_requirement,
                "experience_requirement": job.experience_requirement,
                "description": job.description,
                "location": job.location,
                "employment_type": job.employment_type,
                "salary_range": job.salary_range,
                "is_demo": job.is_demo,
                "match_score": match["match_score"],
                "matching_skills": match["matching_skills"],
                "missing_skills": match["missing_skills"],
                "why_recommended": match["why_recommended"],
                "recommended_action": match["recommended_action"],
                "breakdown": match["breakdown"],
                "application": {
                    "id": app.id,
                    "status": app.status,
                    "cover_note": app.cover_note,
                    "applied_at": app.applied_at.isoformat() if app.applied_at else None,
                }
                if app
                else None,
            }
        )

    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results


@router.post("/jobs/{job_id}/apply")
def apply_or_save_job(
    job_id: int,
    payload: JobApplyRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id, Job.is_active == True).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job opportunity not found.")

    sp = _get_student_profile(current_user, db)
    submissions = db.query(ProjectSubmission).filter(ProjectSubmission.user_id == current_user.id).all()
    completed_proj_skills: List[str] = []
    for sub in submissions:
        if sub.progress_percent >= 50 and sub.project:
            completed_proj_skills.extend(sub.project.required_skills or [])

    match = compute_job_match(
        sp.technical_skills or [],
        sp.education or "",
        sp.experience_level or "Beginner",
        sp.preferred_location or "",
        completed_proj_skills,
        job.required_skills or [],
        job.education_requirement or "",
        job.experience_requirement or "",
        job.location or "",
        job.title,
    )

    app = (
        db.query(JobApplication)
        .filter(JobApplication.job_id == job_id, JobApplication.student_id == current_user.id)
        .first()
    )
    if app:
        app.status = payload.action
        app.match_score = match["match_score"]
        if payload.cover_note is not None:
            app.cover_note = payload.cover_note
    else:
        app = JobApplication(
            job_id=job_id,
            student_id=current_user.id,
            status=payload.action,
            match_score=match["match_score"],
            cover_note=payload.cover_note or "",
        )
        db.add(app)

    if payload.action == "applied" and job.employer and job.employer.user_id:
        db.add(
            Notification(
                user_id=job.employer.user_id,
                title="New Demo Candidate Application",
                message=f"{current_user.full_name} applied for {job.title} ({match['match_score']}% match).",
                link="/employer",
            )
        )

    db.commit()
    db.refresh(app)
    return {
        "id": app.id,
        "status": app.status,
        "match_score": app.match_score,
        "applied_at": app.applied_at.isoformat() if app.applied_at else None,
    }


@router.get("/applications")
def my_applications(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    apps = (
        db.query(JobApplication)
        .filter(JobApplication.student_id == current_user.id)
        .order_by(JobApplication.updated_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "job_id": a.job_id,
            "job_title": a.job.title if a.job else "Role",
            "company_name": a.job.company_name if a.job else "Company",
            "location": a.job.location if a.job else "",
            "status": a.status,
            "match_score": a.match_score,
            "cover_note": a.cover_note,
            "applied_at": a.applied_at.isoformat() if a.applied_at else None,
            "is_demo": a.job.is_demo if a.job else True,
        }
        for a in apps
    ]


# ---------------------------------------------------------
# 4. AI RESUME BUILDER
# ---------------------------------------------------------
@router.get("/resumes")
def get_resumes(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.updated_at.desc()).all()
    if not resumes:
        sp = _get_student_profile(current_user, db)
        submissions = (
            db.query(ProjectSubmission)
            .filter(ProjectSubmission.user_id == current_user.id, ProjectSubmission.progress_percent >= 50)
            .all()
        )
        proj_entries = [
            {
                "title": s.project.title,
                "tech": ", ".join(s.project.required_skills or []),
                "description": s.notes or s.project.description,
            }
            for s in submissions
            if s.project
        ]
        default_resume = Resume(
            user_id=current_user.id,
            title=f"{current_user.full_name} — Resume",
            template="modern",
            personal_info={
                "full_name": current_user.full_name,
                "email": current_user.email,
                "phone": sp.phone or "",
                "location": sp.preferred_location or "India",
                "headline": sp.preferred_job_role or "Software Developer",
                "github": sp.github_url or "",
                "linkedin": sp.linkedin_url or "",
            },
            education=[{"degree": sp.education or "B.Tech", "institution": sp.department or "University", "year": sp.current_year or "2026", "score": ""}],
            skills=sp.technical_skills or [],
            projects=proj_entries,
            certifications=[],
            experience=[],
            achievements=[],
            ai_summary=f"Motivated {sp.preferred_job_role or 'Software Developer'} skilled in {', '.join((sp.technical_skills or ['Python'])[:5])}.",
            quality_score=62,
            analysis={
                "missing_sections": [],
                "suggestions": ["Click 'Run AI Audit & Generate Summary' to tailor your resume."],
                "suggested_keywords": ["REST APIs", "Git", "SQL"],
                "ats_readiness": "Moderate",
            },
        )
        db.add(default_resume)
        db.commit()
        db.refresh(default_resume)
        resumes = [default_resume]

    return [
        {
            "id": r.id,
            "title": r.title,
            "template": r.template,
            "personal_info": r.personal_info or {},
            "education": r.education or [],
            "skills": r.skills or [],
            "projects": r.projects or [],
            "certifications": r.certifications or [],
            "experience": r.experience or [],
            "achievements": r.achievements or [],
            "ai_summary": r.ai_summary or "",
            "quality_score": r.quality_score,
            "analysis": r.analysis or {},
            "updated_at": r.updated_at.isoformat() if r.updated_at else None,
        }
        for r in resumes
    ]


@router.post("/resumes")
async def save_and_analyze_resume(
    payload: ResumeUpsertRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    ai_out = await generate_resume_summary_and_analysis(payload.model_dump())

    if payload.id:
        resume = db.query(Resume).filter(Resume.id == payload.id, Resume.user_id == current_user.id).first()
        if not resume:
            raise HTTPException(status_code=404, detail="Resume not found.")
    else:
        resume = Resume(user_id=current_user.id)
        db.add(resume)

    resume.title = payload.title
    resume.template = payload.template
    resume.personal_info = payload.personal_info
    resume.education = payload.education
    resume.skills = payload.skills
    resume.projects = payload.projects
    resume.certifications = payload.certifications
    resume.experience = payload.experience
    resume.achievements = payload.achievements
    resume.ai_summary = payload.ai_summary if payload.ai_summary else ai_out["ai_summary"]
    resume.quality_score = ai_out["quality_score"]
    resume.analysis = ai_out["analysis"]

    db.commit()
    db.refresh(resume)

    return {
        "id": resume.id,
        "title": resume.title,
        "template": resume.template,
        "personal_info": resume.personal_info,
        "education": resume.education,
        "skills": resume.skills,
        "projects": resume.projects,
        "certifications": resume.certifications,
        "experience": resume.experience,
        "achievements": resume.achievements,
        "ai_summary": resume.ai_summary,
        "quality_score": resume.quality_score,
        "analysis": resume.analysis,
        "updated_at": resume.updated_at.isoformat() if resume.updated_at else None,
    }


# ---------------------------------------------------------
# 5. INTERVIEW PREPARATION HUB
# ---------------------------------------------------------
@router.get("/interview/questions")
def get_interview_questions(
    category: Optional[str] = None,
    question_type: Optional[str] = None,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    query = db.query(InterviewQuestion)
    if category and category != "all":
        query = query.filter(InterviewQuestion.category == category)
    if question_type and question_type != "all":
        query = query.filter(InterviewQuestion.question_type == question_type)
    items = query.all()
    return [
        {
            "id": q.id,
            "category": q.category,
            "question_type": q.question_type,
            "difficulty": q.difficulty,
            "question_text": q.question_text,
            "options": q.options or [],
            "correct_option": q.correct_option,
            "sample_answer": q.sample_answer,
            "explanation": q.explanation,
        }
        for q in items
    ]


@router.post("/interview/submit")
def submit_interview_session(
    payload: InterviewSubmitRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    q_map = {q.id: q for q in db.query(InterviewQuestion).all()}
    correct = 0
    total = 0
    details = []

    for ans in payload.answers:
        q = q_map.get(ans.get("question_id"))
        if not q:
            continue
        total += 1
        selected = ans.get("selected_option")
        is_correct = selected is not None and selected == q.correct_option
        if is_correct:
            correct += 1
        details.append(
            {
                "question_id": q.id,
                "question_text": q.question_text,
                "selected_option": selected,
                "correct_option": q.correct_option,
                "is_correct": is_correct,
                "explanation": q.explanation,
                "sample_answer": q.sample_answer,
            }
        )

    score = round((correct / total) * 100) if total > 0 else 0
    if score >= 80:
        feedback = f"Strong {payload.category} performance ({score}%). You explain core concepts clearly and accurately."
    elif score >= 60:
        feedback = f"Good progress in {payload.category} ({score}%). Review the detailed explanations for missed questions."
    else:
        feedback = f"Developing foundation in {payload.category} ({score}%). Practice the topic explanations and retake the mock."

    sess = InterviewSession(
        user_id=current_user.id,
        category=payload.category,
        mode=payload.mode,
        questions_answered=total,
        correct_count=correct,
        score=score,
        answers_detail=details,
        feedback=feedback,
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)

    return {
        "id": sess.id,
        "category": sess.category,
        "mode": sess.mode,
        "questions_answered": total,
        "correct_count": correct,
        "score": score,
        "feedback": feedback,
        "details": details,
        "created_at": sess.created_at.isoformat() if sess.created_at else None,
    }


@router.get("/interview/history")
def interview_history(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )
    return [
        {
            "id": s.id,
            "category": s.category,
            "mode": s.mode,
            "questions_answered": s.questions_answered,
            "correct_count": s.correct_count,
            "score": s.score,
            "feedback": s.feedback,
            "created_at": s.created_at.isoformat() if s.created_at else None,
        }
        for s in sessions
    ]


# ---------------------------------------------------------
# 6. AFFORDABLE LEARNING HUB
# ---------------------------------------------------------
@router.get("/courses")
def student_courses(
    category: Optional[str] = None,
    price_filter: Optional[str] = None,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Course)
    if category and category != "all":
        query = query.filter(Course.category == category)
    if price_filter == "free":
        query = query.filter(Course.is_free == True)
    elif price_filter == "paid":
        query = query.filter(Course.is_free == False)

    courses = query.all()
    enroll_map = {
        e.course_id: e
        for e in db.query(Enrollment).filter(Enrollment.user_id == current_user.id).all()
    }
    quizzes = db.query(ModuleQuiz).all()
    quiz_map = {(q.course_id, q.module_id): q for q in quizzes}

    attempts = (
        db.query(ModuleQuizAttempt)
        .filter(ModuleQuizAttempt.user_id == current_user.id)
        .all()
    )
    attempts_by_key: dict[tuple[int, int], list[ModuleQuizAttempt]] = {}
    for att in attempts:
        attempts_by_key.setdefault((att.course_id, att.module_id), []).append(att)

    result = []
    for c in courses:
        sanitized_modules = sanitize_course_modules_for_student(c.modules or [])
        for mod in sanitized_modules:
            mid = int(mod.get("id", 0))
            mq = quiz_map.get((c.id, mid))
            mod_atts = attempts_by_key.get((c.id, mid), [])
            best_score = max((a.score_percent for a in mod_atts), default=None)
            passed_any = any(a.passed for a in mod_atts)
            mod["quiz_summary"] = {
                "question_count": len(mq.questions or []) if mq and mq.status != "needs_transcript" else 0,
                "passing_score": mq.passing_score if mq else 70,
                "status": mq.status if mq else "needs_transcript",
                "content_source": mq.content_source if mq else "none",
                "passed": passed_any,
                "best_score": best_score,
                "attempts_count": len(mod_atts),
            }

        enr = enroll_map.get(c.id)
        result.append(
            {
                "id": c.id,
                "title": c.title,
                "category": c.category,
                "level": c.level,
                "instructor": c.instructor,
                "duration": c.duration,
                "price": c.price,
                "is_free": c.is_free,
                "description": c.description,
                "video_url": c.video_url or "",
                "skills_taught": c.skills_taught or [],
                "modules": sanitized_modules,
                "rating": c.rating,
                "enrolled_count": c.enrolled_count,
                "enrollment": {
                    "id": enr.id,
                    "progress_percent": enr.progress_percent,
                    "completed_lessons": enr.completed_lessons or [],
                    "video_progress": enr.video_progress or {},
                    "quiz_score": enr.quiz_score,
                    "completed": enr.completed,
                    "certificate_code": enr.certificate_code,
                }
                if enr
                else None,
            }
        )
    return result


def _find_course_module(course: Course, module_id: int) -> Optional[dict]:
    for mod in course.modules or []:
        if int(mod.get("id", 0)) == module_id:
            return mod
    return None


def _serialize_attempt_summary(a: ModuleQuizAttempt) -> dict:
    return {
        "id": a.id,
        "attempt_number": a.attempt_number,
        "correct_count": a.correct_count,
        "total_questions": a.total_questions,
        "score_percent": a.score_percent,
        "passing_score": a.passing_score,
        "passed": a.passed,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


@router.get("/courses/{course_id}/modules/{module_id}/quiz")
async def get_module_quiz(
    course_id: int,
    module_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    mod = _find_course_module(course, module_id)
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found.")

    mq = (
        db.query(ModuleQuiz)
        .filter(ModuleQuiz.course_id == course_id, ModuleQuiz.module_id == module_id)
        .first()
    )
    if not mq:
        v_url = str(mod.get("video_url") or course.video_url or "").strip()
        gen = await generate_quiz_from_content(
            course_title=course.title,
            module_title=str(mod.get("title") or f"Module {module_id}"),
            video_url=v_url,
            transcript=mod.get("transcript"),
            reading=mod.get("reading"),
            question_count=5,
            fetch_captions=True,
        )
        mq = ModuleQuiz(
            course_id=course_id,
            module_id=module_id,
            video_url=v_url,
            transcript=gen.get("transcript") or "",
            content_source=gen.get("content_source") or "none",
            source_hash=gen.get("source_hash") or "",
            question_count=len(gen.get("questions") or []) or 5,
            passing_score=70,
            status=gen.get("status") or "needs_transcript",
            generation_mode=gen.get("generation_mode") or "unavailable",
            questions=gen.get("questions") or [],
        )
        db.add(mq)
        db.commit()
        db.refresh(mq)

    attempts = (
        db.query(ModuleQuizAttempt)
        .filter(
            ModuleQuizAttempt.user_id == current_user.id,
            ModuleQuizAttempt.course_id == course_id,
            ModuleQuizAttempt.module_id == module_id,
        )
        .order_by(ModuleQuizAttempt.attempt_number.desc(), ModuleQuizAttempt.id.desc())
        .all()
    )
    enr = (
        db.query(Enrollment)
        .filter(Enrollment.user_id == current_user.id, Enrollment.course_id == course_id)
        .first()
    )

    is_available = mq.status != "needs_transcript" and len(mq.questions or []) > 0
    latest = attempts[0] if attempts else None
    best_score = max((a.score_percent for a in attempts), default=None)
    passed_any = any(a.passed for a in attempts)
    mod_completed = bool(enr and module_id in (enr.completed_lessons or []))

    return {
        "quiz_id": mq.id,
        "course_id": course_id,
        "module_id": module_id,
        "module_title": mod.get("title") or f"Module {module_id}",
        "video_url": mq.video_url or mod.get("video_url") or course.video_url or "",
        "passing_score": mq.passing_score or 70,
        "question_count": len(mq.questions or []) if is_available else 0,
        "status": mq.status,
        "content_source": mq.content_source,
        "generation_mode": mq.generation_mode,
        "has_transcript": bool((mq.transcript or "").strip()),
        # Answer keys and explanations are NEVER returned here before submission
        "questions": sanitize_quiz_for_student(mq.questions) if is_available else [],
        "unavailable_reason": (
            None
            if is_available
            else "No video transcript, captions, or quiz questions are available for this module yet. Ask an instructor/admin to upload a transcript or add questions."
        ),
        "passed": passed_any,
        "best_score": best_score,
        "attempts_count": len(attempts),
        "attempts": [_serialize_attempt_summary(a) for a in attempts],
        "latest_attempt": {
            **_serialize_attempt_summary(latest),
            "results_detail": latest.results_detail or [],
        }
        if latest
        else None,
        "module_completed": mod_completed,
    }


@router.post("/courses/{course_id}/modules/{module_id}/quiz/submit")
def submit_module_quiz(
    course_id: int,
    module_id: int,
    payload: ModuleQuizSubmitRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    mod = _find_course_module(course, module_id)
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found.")

    mq = (
        db.query(ModuleQuiz)
        .filter(ModuleQuiz.course_id == course_id, ModuleQuiz.module_id == module_id)
        .first()
    )
    if not mq or mq.status == "needs_transcript" or not (mq.questions or []):
        raise HTTPException(
            status_code=400,
            detail="No active quiz is available for this module yet.",
        )

    questions = list(mq.questions or [])
    answers = payload.answers or {}
    results_detail = []
    correct_count = 0

    for idx, q in enumerate(questions):
        qid = str(q.get("id") or f"q{idx + 1}")
        if qid not in answers:
            raise HTTPException(
                status_code=400,
                detail=f"Please answer all {len(questions)} questions before submitting (missing {qid}).",
            )
        selected = int(answers[qid])
        if selected < 0 or selected > 3:
            raise HTTPException(status_code=400, detail=f"Invalid option index for {qid}.")

        correct_idx = int(q.get("correct_option", 0))
        is_correct = selected == correct_idx
        if is_correct:
            correct_count += 1

        results_detail.append(
            {
                "question_id": qid,
                "question": q.get("question"),
                "options": q.get("options") or [],
                "selected_option": selected,
                "correct_option": correct_idx,
                "is_correct": is_correct,
                "explanation": q.get("explanation") or "",
                "timestamp_label": q.get("timestamp_label"),
                "timestamp_seconds": q.get("timestamp_seconds"),
                "category": q.get("category") or "concept",
            }
        )

    total_q = len(questions)
    score_percent = round((correct_count / total_q) * 100) if total_q else 0
    passing_score = mq.passing_score or 70
    passed = score_percent >= passing_score

    prev_attempts = (
        db.query(ModuleQuizAttempt)
        .filter(
            ModuleQuizAttempt.user_id == current_user.id,
            ModuleQuizAttempt.course_id == course_id,
            ModuleQuizAttempt.module_id == module_id,
        )
        .all()
    )
    attempt_num = len(prev_attempts) + 1
    attempt = ModuleQuizAttempt(
        user_id=current_user.id,
        course_id=course_id,
        module_id=module_id,
        quiz_id=mq.id,
        attempt_number=attempt_num,
        answers=answers,
        results_detail=results_detail,
        correct_count=correct_count,
        total_questions=total_q,
        score_percent=score_percent,
        passing_score=passing_score,
        passed=passed,
    )
    db.add(attempt)

    enr = (
        db.query(Enrollment)
        .filter(Enrollment.user_id == current_user.id, Enrollment.course_id == course_id)
        .first()
    )
    if not enr:
        enr = Enrollment(
            user_id=current_user.id,
            course_id=course_id,
            progress_percent=0,
            completed_lessons=[],
            video_progress={},
        )
        course.enrolled_count = (course.enrolled_count or 0) + 1
        db.add(enr)
        db.flush()

    lessons = list(enr.completed_lessons or [])
    if passed and module_id not in lessons:
        lessons.append(module_id)
        enr.completed_lessons = sorted(lessons)

    total_modules = max(len(course.modules or []), 1)
    enr.progress_percent = min(100, round((len(enr.completed_lessons or []) / total_modules) * 100))

    # Maintain highest score across retries without granting duplicate completion credits
    enr.quiz_score = max(int(enr.quiz_score or 0), score_percent)

    if passed and enr.progress_percent >= 100 and not enr.completed:
        enr.completed = True
        enr.completed_at = datetime.now(timezone.utc)
        enr.certificate_code = enr.certificate_code or (
            f"SB-DEMO-{current_user.id}C{course.id}-{uuid.uuid4().hex[:6].upper()}"
        )
        sp = _get_student_profile(current_user, db)
        sp.career_readiness_score = min(98, (sp.career_readiness_score or 50) + 3)

    db.commit()
    db.refresh(attempt)
    db.refresh(enr)

    all_attempts = prev_attempts + [attempt]
    best_score = max(a.score_percent for a in all_attempts)
    passed_ever = any(a.passed for a in all_attempts)

    return {
        "attempt": {
            **_serialize_attempt_summary(attempt),
            "results_detail": results_detail,
        },
        "best_score": best_score,
        "passed_ever": passed_ever,
        "attempts_count": len(all_attempts),
        "module_completed": module_id in (enr.completed_lessons or []),
        "enrollment": {
            "id": enr.id,
            "progress_percent": enr.progress_percent,
            "completed_lessons": enr.completed_lessons or [],
            "video_progress": enr.video_progress or {},
            "quiz_score": enr.quiz_score,
            "completed": enr.completed,
            "certificate_code": enr.certificate_code,
        },
    }


@router.post("/courses/{course_id}/enroll")
def enroll_course(
    course_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    existing = (
        db.query(Enrollment)
        .filter(Enrollment.user_id == current_user.id, Enrollment.course_id == course_id)
        .first()
    )
    if existing:
        return {"id": existing.id, "progress_percent": existing.progress_percent}

    enr = Enrollment(user_id=current_user.id, course_id=course_id, progress_percent=0, completed_lessons=[])
    course.enrolled_count = (course.enrolled_count or 0) + 1
    db.add(enr)
    db.commit()
    db.refresh(enr)
    return {"id": enr.id, "progress_percent": enr.progress_percent}


@router.post("/courses/{course_id}/lesson/{lesson_id}/complete")
def complete_lesson(
    course_id: int,
    lesson_id: int,
    quiz_score: Optional[int] = None,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    enr = (
        db.query(Enrollment)
        .filter(Enrollment.user_id == current_user.id, Enrollment.course_id == course_id)
        .first()
    )
    if not enr:
        enr = Enrollment(user_id=current_user.id, course_id=course_id, completed_lessons=[])
        db.add(enr)
        db.flush()

    lessons = list(enr.completed_lessons or [])
    if lesson_id not in lessons:
        lessons.append(lesson_id)
    enr.completed_lessons = sorted(lessons)

    total_modules = max(len(course.modules or []), 1)
    enr.progress_percent = min(100, round((len(enr.completed_lessons) / total_modules) * 100))

    if quiz_score is not None:
        enr.quiz_score = quiz_score

    if enr.progress_percent >= 100 and not enr.completed:
        enr.completed = True
        enr.completed_at = datetime.now(timezone.utc)
        enr.certificate_code = f"SB-DEMO-{current_user.id}C{course.id}-{uuid.uuid4().hex[:6].upper()}"
        sp = _get_student_profile(current_user, db)
        sp.career_readiness_score = min(98, (sp.career_readiness_score or 50) + 3)

    db.commit()
    db.refresh(enr)
    return {
        "progress_percent": enr.progress_percent,
        "completed_lessons": enr.completed_lessons,
        "video_progress": enr.video_progress or {},
        "quiz_score": enr.quiz_score,
        "completed": enr.completed,
        "certificate_code": enr.certificate_code,
    }


@router.post("/courses/{course_id}/lesson/{lesson_id}/video-progress")
def update_lesson_video_progress(
    course_id: int,
    lesson_id: int,
    payload: VideoProgressUpdateRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    enr = (
        db.query(Enrollment)
        .filter(Enrollment.user_id == current_user.id, Enrollment.course_id == course_id)
        .first()
    )
    if not enr:
        enr = Enrollment(
            user_id=current_user.id,
            course_id=course_id,
            completed_lessons=[],
            video_progress={},
        )
        db.add(enr)
        db.flush()

    vp = dict(enr.video_progress or {})
    key = str(lesson_id)
    prev_entry = vp.get(key) or {}
    duration = max(float(payload.duration_seconds or 0), float(prev_entry.get("duration_seconds") or 0))
    watched = float(payload.watched_seconds or 0)
    if duration > 0:
        watched = min(watched, duration)
        pct = min(100, round((watched / duration) * 100))
    else:
        pct = int(prev_entry.get("percent") or 0)

    prev_pct = int(prev_entry.get("percent") or 0)
    max_pct = max(prev_pct, pct)
    is_done = bool(prev_entry.get("completed")) or max_pct >= 90

    vp[key] = {
        "watched_seconds": round(watched, 1),
        "duration_seconds": round(duration, 1),
        "percent": max_pct,
        "completed": is_done,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    enr.video_progress = vp
    db.commit()
    db.refresh(enr)

    return {
        "lesson_id": lesson_id,
        "video_progress": enr.video_progress,
        "entry": enr.video_progress.get(key),
    }

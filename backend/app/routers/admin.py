from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    AssessmentResult,
    Course,
    EmployerProfile,
    Enrollment,
    Job,
    JobApplication,
    Notification,
    Project,
    ProjectSubmission,
    StudentProfile,
    SupportTicket,
    User,
)
from ..schemas import (
    CourseCreateRequest,
    CourseVideosUpdateRequest,
    ProjectCreateRequest,
    ProjectReviewRequest,
    SupportTicketAdminUpdate,
)
from ..security import require_role
from ..services.video_service import validate_video_url

router = APIRouter(prefix="/api/admin", tags=["Admin Console"])


@router.get("/overview")
def admin_overview(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    students = db.query(User).filter(User.role == "student").all()
    employers = db.query(EmployerProfile).all()
    courses = db.query(Course).all()
    enrollments = db.query(Enrollment).all()
    projects = db.query(Project).all()
    submissions = db.query(ProjectSubmission).all()
    jobs = db.query(Job).all()
    applications = db.query(JobApplication).all()
    tickets = db.query(SupportTicket).all()
    assessments = db.query(AssessmentResult).all()

    return {
        "metrics": {
            "total_students": len(students),
            "demo_students": sum(1 for s in students if s.is_demo),
            "real_students": sum(1 for s in students if not s.is_demo),
            "active_learners": len({e.user_id for e in enrollments}),
            "total_employers": len(employers),
            "total_courses": len(courses),
            "course_completions": sum(1 for e in enrollments if e.completed),
            "total_projects": len(projects),
            "project_completions": sum(1 for s in submissions if s.status in ("submitted", "reviewed")),
            "total_jobs": len(jobs),
            "job_applications": sum(1 for a in applications if a.status != "saved"),
            "open_tickets": sum(1 for t in tickets if t.status != "resolved"),
            "assessments_taken": len(assessments),
        },
        "charts": {
            "activity_funnel": [
                {"stage": "Students", "count": len(students)},
                {"stage": "Assessed", "count": len({a.user_id for a in assessments})},
                {"stage": "Active Learners", "count": len({e.user_id for e in enrollments})},
                {"stage": "Project Submitters", "count": len({s.user_id for s in submissions if s.status in ("submitted", "reviewed")})},
                {"stage": "Applicants", "count": len({a.student_id for a in applications if a.status != "saved"})},
            ],
            "monthly_demo_trend": [
                {"month": "Jul", "students": 4, "completions": 2, "applications": 1},
                {"month": "Aug", "students": 6, "completions": 3, "applications": 2},
                {"month": "Sep", "students": 7, "completions": 4, "applications": 3},
                {"month": "Oct", "students": 8, "completions": 5, "applications": 4},
                {"month": "Nov", "students": 9, "completions": 6, "applications": 4},
                {"month": "Dec", "students": len(students), "completions": sum(1 for e in enrollments if e.completed), "applications": sum(1 for a in applications if a.status != "saved")},
            ],
        },
    }


@router.get("/students")
def list_students(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(User).filter(User.role == "student").order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "is_active": u.is_active,
            "is_demo": u.is_demo,
            "education": u.student_profile.education if u.student_profile else "",
            "skill_level": u.student_profile.skill_level if u.student_profile else "Developing",
            "readiness": u.student_profile.career_readiness_score if u.student_profile else 0,
            "skills": u.student_profile.technical_skills if u.student_profile else [],
        }
        for u in users
    ]


@router.get("/employers")
def list_employers(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    emps = db.query(EmployerProfile).all()
    return [
        {
            "id": e.id,
            "user_id": e.user_id,
            "company_name": e.company_name,
            "industry": e.industry,
            "location": e.location,
            "verified": e.verified,
            "is_demo": e.is_demo,
            "job_count": len(e.jobs),
        }
        for e in emps
    ]


@router.patch("/employers/{employer_id}/verify")
def toggle_employer_verify(
    employer_id: int,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    ep = db.query(EmployerProfile).filter(EmployerProfile.id == employer_id).first()
    if not ep:
        raise HTTPException(status_code=404, detail="Employer not found.")
    ep.verified = not ep.verified
    db.commit()
    return {"id": ep.id, "verified": ep.verified}


@router.get("/courses")
def admin_list_courses(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    courses = db.query(Course).order_by(Course.id.asc()).all()
    return [
        {
            "id": c.id,
            "title": c.title,
            "category": c.category,
            "level": c.level,
            "is_free": c.is_free,
            "price": c.price,
            "video_url": c.video_url or "",
            "modules": c.modules or [],
        }
        for c in courses
    ]


@router.post("/courses")
def admin_create_course(
    payload: CourseCreateRequest,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    ok, _vtype, norm_or_err = validate_video_url(payload.video_url)
    if not ok:
        raise HTTPException(status_code=400, detail=norm_or_err)

    c = Course(
        title=payload.title,
        category=payload.category,
        level=payload.level,
        instructor=payload.instructor,
        duration=payload.duration,
        price=0.0 if payload.is_free else payload.price,
        is_free=payload.is_free,
        description=payload.description,
        video_url=norm_or_err,
        skills_taught=payload.skills_taught,
        modules=[
            {
                "id": 1,
                "title": f"Module 1: Introduction to {payload.title}",
                "duration": "45 min",
                "video_title": f"Course Kickoff: {payload.title}",
                "video_url": norm_or_err,
                "reading": payload.description,
                "quiz": {
                    "question": f"What is a core goal of {payload.title}?",
                    "options": ["Practical applied mastery", "Skipping fundamentals", "Hardcoding secrets", "None"],
                    "correct": 0,
                },
            }
        ],
        is_demo=False,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": c.id, "title": c.title, "video_url": c.video_url}


@router.put("/courses/{course_id}/videos")
def admin_update_course_videos(
    course_id: int,
    payload: CourseVideosUpdateRequest,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    if payload.video_url is not None:
        ok, _vtype, norm_or_err = validate_video_url(payload.video_url)
        if not ok:
            raise HTTPException(status_code=400, detail=f"Course video URL error: {norm_or_err}")
        course.video_url = norm_or_err

    mods = [dict(m) for m in (course.modules or [])]
    updates_by_id = {m.module_id: m for m in payload.modules}
    for mod in mods:
        mid = int(mod.get("id", 0))
        if mid in updates_by_id:
            upd = updates_by_id[mid]
            if upd.video_url is not None:
                ok, _vtype, norm_or_err = validate_video_url(upd.video_url)
                if not ok:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Module {mid} video URL error: {norm_or_err}",
                    )
                mod["video_url"] = norm_or_err
            if upd.video_title is not None and upd.video_title.strip():
                mod["video_title"] = upd.video_title.strip()

    course.modules = mods
    db.commit()
    db.refresh(course)
    return {
        "id": course.id,
        "title": course.title,
        "video_url": course.video_url or "",
        "modules": course.modules or [],
    }


@router.post("/projects")
def admin_create_project(
    payload: ProjectCreateRequest,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    p = Project(
        title=payload.title,
        level=payload.level,
        category=payload.category,
        description=payload.description,
        required_skills=payload.required_skills,
        estimated_duration=payload.estimated_duration,
        learning_objectives=payload.learning_objectives or ["Build end-to-end solution"],
        steps=payload.steps or ["Plan architecture", "Implement core logic", "Test & submit"],
        is_demo=False,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return {"id": p.id, "title": p.title}


@router.get("/submissions")
def list_project_submissions(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    subs = db.query(ProjectSubmission).order_by(ProjectSubmission.updated_at.desc()).all()
    return [
        {
            "id": s.id,
            "student_name": s.user.full_name if s.user else "Student",
            "project_title": s.project.title if s.project else "Project",
            "level": s.project.level if s.project else "",
            "status": s.status,
            "progress_percent": s.progress_percent,
            "repo_url": s.repo_url,
            "file_name": s.file_name,
            "notes": s.notes,
            "admin_feedback": s.admin_feedback,
        }
        for s in subs
    ]


@router.patch("/submissions/{sub_id}/review")
def review_submission(
    sub_id: int,
    payload: ProjectReviewRequest,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    sub = db.query(ProjectSubmission).filter(ProjectSubmission.id == sub_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")
    sub.admin_feedback = payload.feedback
    sub.status = payload.status
    db.add(
        Notification(
            user_id=sub.user_id,
            title="Project Submission Reviewed",
            message=f"Admin reviewed '{sub.project.title if sub.project else 'your project'}': {payload.feedback}",
            link="/projects",
        )
    )
    db.commit()
    return {"id": sub.id, "status": sub.status}


@router.get("/jobs")
def admin_list_jobs(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    jobs = db.query(Job).order_by(Job.created_at.desc()).all()
    return [
        {
            "id": j.id,
            "title": j.title,
            "company_name": j.company_name,
            "location": j.location,
            "employment_type": j.employment_type,
            "is_active": j.is_active,
            "is_demo": j.is_demo,
            "applications": len(j.applications),
        }
        for j in jobs
    ]


@router.patch("/jobs/{job_id}/toggle")
def admin_toggle_job(
    job_id: int,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    job.is_active = not job.is_active
    db.commit()
    return {"id": job.id, "is_active": job.is_active}


@router.get("/tickets")
def admin_list_tickets(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    tickets = db.query(SupportTicket).order_by(SupportTicket.created_at.desc()).all()
    return [
        {
            "id": t.id,
            "user_name": t.user.full_name if t.user else "User",
            "user_email": t.user.email if t.user else "",
            "category": t.category,
            "subject": t.subject,
            "description": t.description,
            "status": t.status,
            "priority": t.priority,
            "admin_reply": t.admin_reply,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in tickets
    ]


@router.patch("/tickets/{ticket_id}")
def admin_update_ticket(
    ticket_id: int,
    payload: SupportTicketAdminUpdate,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    ticket = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Support ticket not found.")
    ticket.status = payload.status
    if payload.admin_reply is not None:
        ticket.admin_reply = payload.admin_reply
    db.add(
        Notification(
            user_id=ticket.user_id,
            title=f"Support Ticket #{ticket.id} Updated",
            message=f"Status: {ticket.status}. {ticket.admin_reply or ''}".strip(),
            link="/support",
        )
    )
    db.commit()
    return {"id": ticket.id, "status": ticket.status, "admin_reply": ticket.admin_reply}

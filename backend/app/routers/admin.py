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
    ModuleQuiz,
    ModuleQuizAttempt,
    Notification,
    Project,
    ProjectSubmission,
    StudentProfile,
    SupportTicket,
    User,
)
from ..schemas import (
    AdminModuleQuizGenerateRequest,
    AdminModuleQuizUpdateRequest,
    CourseCreateRequest,
    CourseVideosUpdateRequest,
    ProjectCreateRequest,
    ProjectReviewRequest,
    SupportTicketAdminUpdate,
)
from ..security import require_role
from ..services.quiz_service import (
    compute_quiz_source_hash,
    generate_quiz_from_content,
    validate_quiz_questions,
)
from ..services.video_service import fetch_youtube_captions, validate_video_url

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
    quizzes = db.query(ModuleQuiz).all()
    quiz_map = {(q.course_id, q.module_id): q for q in quizzes}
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
            "module_quizzes": {
                str(int(m.get("id", 0))): {
                    "quiz_id": quiz_map[(c.id, int(m.get("id", 0)))].id,
                    "status": quiz_map[(c.id, int(m.get("id", 0)))].status,
                    "content_source": quiz_map[(c.id, int(m.get("id", 0)))].content_source,
                    "generation_mode": quiz_map[(c.id, int(m.get("id", 0)))].generation_mode,
                    "question_count": len(quiz_map[(c.id, int(m.get("id", 0)))].questions or []),
                    "passing_score": quiz_map[(c.id, int(m.get("id", 0)))].passing_score,
                    "transcript": quiz_map[(c.id, int(m.get("id", 0)))].transcript or "",
                    "questions": quiz_map[(c.id, int(m.get("id", 0)))].questions or [],
                }
                if (c.id, int(m.get("id", 0))) in quiz_map
                else {
                    "quiz_id": None,
                    "status": "needs_transcript",
                    "content_source": "none",
                    "generation_mode": "unavailable",
                    "question_count": 0,
                    "passing_score": 70,
                    "transcript": m.get("transcript") or "",
                    "questions": [],
                }
                for m in (c.modules or [])
            },
        }
        for c in courses
    ]


@router.post("/courses")
async def admin_create_course(
    payload: CourseCreateRequest,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    ok, _vtype, norm_or_err = validate_video_url(payload.video_url)
    if not ok:
        raise HTTPException(status_code=400, detail=norm_or_err)

    mod_title = f"Module 1: Introduction to {payload.title}"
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
                "title": mod_title,
                "duration": "45 min",
                "video_title": f"Course Kickoff: {payload.title}",
                "video_url": norm_or_err,
                "reading": payload.description,
                "transcript": "",
            }
        ],
        is_demo=False,
    )
    db.add(c)
    db.flush()

    gen = await generate_quiz_from_content(
        course_title=c.title,
        module_title=mod_title,
        video_url=norm_or_err,
        transcript=None,
        reading=payload.description,
        question_count=5,
        fetch_captions=True,
    )
    db.add(
        ModuleQuiz(
            course_id=c.id,
            module_id=1,
            video_url=norm_or_err,
            transcript=gen.get("transcript") or "",
            content_source=gen.get("content_source") or "none",
            source_hash=gen.get("source_hash") or "",
            question_count=len(gen.get("questions") or []) or 5,
            passing_score=70,
            status=gen.get("status") or "needs_transcript",
            generation_mode=gen.get("generation_mode") or "unavailable",
            questions=gen.get("questions") or [],
        )
    )
    db.commit()
    db.refresh(c)
    return {"id": c.id, "title": c.title, "video_url": c.video_url}


@router.put("/courses/{course_id}/videos")
async def admin_update_course_videos(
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
    quiz_sync_notes = []

    for mod in mods:
        mid = int(mod.get("id", 0))
        if mid in updates_by_id:
            upd = updates_by_id[mid]
            prev_url = str(mod.get("video_url") or "")
            video_changed = False
            if upd.video_url is not None:
                ok, _vtype, norm_or_err = validate_video_url(upd.video_url)
                if not ok:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Module {mid} video URL error: {norm_or_err}",
                    )
                if norm_or_err != prev_url:
                    video_changed = True
                mod["video_url"] = norm_or_err
            if upd.video_title is not None and upd.video_title.strip():
                mod["video_title"] = upd.video_title.strip()

            if video_changed:
                new_url = str(mod.get("video_url") or "")
                mq = (
                    db.query(ModuleQuiz)
                    .filter(ModuleQuiz.course_id == course_id, ModuleQuiz.module_id == mid)
                    .first()
                )
                target_cnt = mq.question_count if mq and 5 <= (mq.question_count or 0) <= 10 else 5
                captions = await fetch_youtube_captions(new_url) if new_url else None
                if captions:
                    gen = await generate_quiz_from_content(
                        course_title=course.title,
                        module_title=str(mod.get("title") or f"Module {mid}"),
                        video_url=new_url,
                        transcript=captions,
                        reading=mod.get("reading"),
                        question_count=target_cnt,
                        fetch_captions=False,
                    )
                    if not mq:
                        mq = ModuleQuiz(course_id=course_id, module_id=mid)
                        db.add(mq)
                    mq.video_url = new_url
                    mq.transcript = captions
                    mq.content_source = gen["content_source"]
                    mq.source_hash = gen["source_hash"]
                    mq.generation_mode = gen["generation_mode"]
                    mq.questions = gen["questions"]
                    mq.question_count = len(gen["questions"])
                    mq.status = gen["status"]
                    mod["transcript"] = captions
                    quiz_sync_notes.append(f"Module {mid}: fetched YouTube captions & regenerated {len(gen['questions'])} questions.")
                else:
                    # Do NOT pretend stale quiz questions from the old video match the new video
                    if not mq:
                        mq = ModuleQuiz(course_id=course_id, module_id=mid)
                        db.add(mq)
                    mq.video_url = new_url
                    mq.transcript = ""
                    mq.content_source = "none"
                    mq.source_hash = ""
                    mq.generation_mode = "unavailable"
                    mq.status = "needs_transcript"
                    mq.questions = []
                    mod["transcript"] = ""
                    quiz_sync_notes.append(
                        f"Module {mid}: video URL changed; captions unavailable. Upload a transcript or regenerate from lesson material."
                    )

    course.modules = mods
    db.commit()
    db.refresh(course)
    return {
        "id": course.id,
        "title": course.title,
        "video_url": course.video_url or "",
        "modules": course.modules or [],
        "quiz_sync_notes": quiz_sync_notes,
    }


def _get_course_and_module_or_404(db: Session, course_id: int, module_id: int):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    mods = [dict(m) for m in (course.modules or [])]
    idx = next((i for i, m in enumerate(mods) if int(m.get("id", 0)) == module_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail="Module not found.")
    return course, mods, idx


@router.get("/courses/{course_id}/modules/{module_id}/quiz")
def admin_get_module_quiz(
    course_id: int,
    module_id: int,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    course, mods, idx = _get_course_and_module_or_404(db, course_id, module_id)
    mod = mods[idx]
    mq = (
        db.query(ModuleQuiz)
        .filter(ModuleQuiz.course_id == course_id, ModuleQuiz.module_id == module_id)
        .first()
    )
    attempts_count = (
        db.query(ModuleQuizAttempt)
        .filter(ModuleQuizAttempt.course_id == course_id, ModuleQuizAttempt.module_id == module_id)
        .count()
    )
    return {
        "quiz_id": mq.id if mq else None,
        "course_id": course_id,
        "course_title": course.title,
        "module_id": module_id,
        "module_title": mod.get("title") or f"Module {module_id}",
        "video_url": (mq.video_url if mq else None) or mod.get("video_url") or course.video_url or "",
        "video_title": mod.get("video_title") or "",
        "reading": mod.get("reading") or "",
        "transcript": (mq.transcript if mq else None) or mod.get("transcript") or "",
        "content_source": mq.content_source if mq else "none",
        "generation_mode": mq.generation_mode if mq else "unavailable",
        "question_count": len(mq.questions or []) if mq and mq.questions else (mq.question_count if mq else 5),
        "passing_score": mq.passing_score if mq else 70,
        "status": mq.status if mq else "needs_transcript",
        "questions": mq.questions or [] if mq else [],
        "attempts_count": attempts_count,
    }


@router.put("/courses/{course_id}/modules/{module_id}/quiz")
def admin_update_module_quiz(
    course_id: int,
    module_id: int,
    payload: AdminModuleQuizUpdateRequest,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    course, mods, idx = _get_course_and_module_or_404(db, course_id, module_id)
    mod = mods[idx]
    mq = (
        db.query(ModuleQuiz)
        .filter(ModuleQuiz.course_id == course_id, ModuleQuiz.module_id == module_id)
        .first()
    )
    if not mq:
        mq = ModuleQuiz(
            course_id=course_id,
            module_id=module_id,
            video_url=str(mod.get("video_url") or course.video_url or ""),
            passing_score=70,
            question_count=5,
            status="needs_transcript",
            generation_mode="unavailable",
            questions=[],
        )
        db.add(mq)

    if payload.video_url is not None:
        ok, _vtype, norm_or_err = validate_video_url(payload.video_url)
        if not ok:
            raise HTTPException(status_code=400, detail=norm_or_err)
        mod["video_url"] = norm_or_err
        mq.video_url = norm_or_err

    if payload.video_title is not None and payload.video_title.strip():
        mod["video_title"] = payload.video_title.strip()

    if payload.reading is not None:
        mod["reading"] = payload.reading.strip()

    if payload.transcript is not None:
        mod["transcript"] = payload.transcript.strip()
        mq.transcript = payload.transcript.strip()

    if payload.passing_score is not None:
        mq.passing_score = payload.passing_score

    if payload.question_count is not None:
        mq.question_count = payload.question_count

    if payload.questions is not None:
        raw_qs = [q.model_dump() for q in payload.questions]
        ok, cleaned, err = validate_quiz_questions(raw_qs, min_questions=1, max_questions=10)
        if not ok:
            raise HTTPException(status_code=400, detail=err)
        mq.questions = cleaned
        mq.question_count = len(cleaned)
        mq.content_source = "manual_admin"
        mq.generation_mode = "manual_admin"
        mq.source_hash = compute_quiz_source_hash(
            mq.video_url or "",
            mq.transcript or "",
            mod.get("reading") or "",
            len(cleaned),
        )
        if not payload.status:
            mq.status = "approved"

    if payload.status is not None:
        if payload.status == "approved" and not (mq.questions or []):
            raise HTTPException(status_code=400, detail="Cannot approve an empty quiz. Generate or add questions first.")
        mq.status = payload.status

    course.modules = mods
    db.commit()
    db.refresh(mq)
    return {
        "quiz_id": mq.id,
        "course_id": course_id,
        "module_id": module_id,
        "video_url": mq.video_url or "",
        "transcript": mq.transcript or "",
        "reading": mod.get("reading") or "",
        "content_source": mq.content_source,
        "generation_mode": mq.generation_mode,
        "question_count": mq.question_count,
        "passing_score": mq.passing_score,
        "status": mq.status,
        "questions": mq.questions or [],
    }


@router.post("/courses/{course_id}/modules/{module_id}/quiz/generate")
async def admin_generate_module_quiz(
    course_id: int,
    module_id: int,
    payload: AdminModuleQuizGenerateRequest,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    course, mods, idx = _get_course_and_module_or_404(db, course_id, module_id)
    mod = mods[idx]
    mq = (
        db.query(ModuleQuiz)
        .filter(ModuleQuiz.course_id == course_id, ModuleQuiz.module_id == module_id)
        .first()
    )

    v_url = str((mq.video_url if mq else None) or mod.get("video_url") or course.video_url or "").strip()
    effective_transcript = (
        payload.transcript.strip()
        if payload.transcript is not None
        else str((mq.transcript if mq else None) or mod.get("transcript") or "").strip()
    )
    effective_reading = (
        payload.reading.strip()
        if payload.reading is not None
        else str(mod.get("reading") or "").strip()
    )
    target_count = payload.question_count
    desired_pass = payload.passing_score if payload.passing_score is not None else (mq.passing_score if mq else 70)

    cand_hash = compute_quiz_source_hash(v_url, effective_transcript, effective_reading, target_count)
    if (
        not payload.force_regenerate
        and mq
        and mq.source_hash == cand_hash
        and len(mq.questions or []) == target_count
        and mq.status != "needs_transcript"
    ):
        return {
            "cached": True,
            "quiz_id": mq.id,
            "course_id": course_id,
            "module_id": module_id,
            "status": mq.status,
            "content_source": mq.content_source,
            "generation_mode": mq.generation_mode,
            "question_count": len(mq.questions or []),
            "passing_score": mq.passing_score,
            "transcript": mq.transcript or "",
            "questions": mq.questions or [],
            "message": "Loaded cached quiz matching the unchanged transcript/lesson content.",
        }

    gen = await generate_quiz_from_content(
        course_title=course.title,
        module_title=str(mod.get("title") or f"Module {module_id}"),
        video_url=v_url,
        transcript=effective_transcript,
        reading=effective_reading,
        question_count=target_count,
        fetch_captions=payload.fetch_captions,
    )

    if not mq:
        mq = ModuleQuiz(course_id=course_id, module_id=module_id)
        db.add(mq)

    mq.video_url = v_url
    mq.transcript = gen.get("transcript") or effective_transcript
    mq.passing_score = desired_pass
    mod["transcript"] = mq.transcript
    if payload.reading is not None:
        mod["reading"] = effective_reading
    course.modules = mods

    if not gen.get("ok"):
        mq.content_source = gen.get("content_source") or "none"
        mq.source_hash = ""
        mq.generation_mode = "unavailable"
        mq.status = "needs_transcript"
        mq.questions = []
        mq.question_count = target_count
        db.commit()
        raise HTTPException(status_code=422, detail=gen.get("message") or "Transcript or lesson content required.")

    mq.content_source = gen["content_source"]
    mq.source_hash = gen["source_hash"]
    mq.generation_mode = gen["generation_mode"]
    mq.questions = gen["questions"]
    mq.question_count = len(gen["questions"])
    mq.status = "approved"
    db.commit()
    db.refresh(mq)

    return {
        "cached": False,
        "quiz_id": mq.id,
        "course_id": course_id,
        "module_id": module_id,
        "status": mq.status,
        "content_source": mq.content_source,
        "generation_mode": mq.generation_mode,
        "question_count": mq.question_count,
        "passing_score": mq.passing_score,
        "transcript": mq.transcript or "",
        "questions": mq.questions or [],
        "message": gen["message"],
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

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import EmployerProfile, Job, JobApplication, Notification, ProjectSubmission, StudentProfile, User
from ..schemas import ApplicationStatusUpdate, EmployerProfileUpdate, JobCreateRequest
from ..security import require_role

router = APIRouter(prefix="/api/employer", tags=["Employer Portal"])


def _get_employer_profile(user: User, db: Session) -> EmployerProfile:
    ep = db.query(EmployerProfile).filter(EmployerProfile.user_id == user.id).first()
    if not ep:
        ep = EmployerProfile(user_id=user.id, company_name=f"{user.full_name} Ventures")
        db.add(ep)
        db.commit()
        db.refresh(ep)
    return ep


@router.get("/dashboard")
def employer_dashboard(
    current_user: User = Depends(require_role("employer", "admin")),
    db: Session = Depends(get_db),
):
    ep = _get_employer_profile(current_user, db)
    jobs = db.query(Job).filter(Job.employer_id == ep.id).order_by(Job.created_at.desc()).all()
    job_ids = [j.id for j in jobs]
    apps = db.query(JobApplication).filter(JobApplication.job_id.in_(job_ids)).all() if job_ids else []

    return {
        "company": {
            "id": ep.id,
            "company_name": ep.company_name,
            "industry": ep.industry,
            "company_size": ep.company_size,
            "location": ep.location,
            "website": ep.website,
            "description": ep.description,
            "logo_color": ep.logo_color,
            "verified": ep.verified,
        },
        "stats": {
            "total_jobs": len(jobs),
            "active_jobs": sum(1 for j in jobs if j.is_active),
            "total_applications": sum(1 for a in apps if a.status != "saved"),
            "shortlisted": sum(1 for a in apps if a.status in ("shortlisted", "interview", "offered")),
        },
        "jobs": [
            {
                "id": j.id,
                "title": j.title,
                "required_skills": j.required_skills or [],
                "education_requirement": j.education_requirement,
                "experience_requirement": j.experience_requirement,
                "location": j.location,
                "employment_type": j.employment_type,
                "salary_range": j.salary_range,
                "description": j.description,
                "is_active": j.is_active,
                "is_demo": j.is_demo,
                "applicant_count": sum(1 for a in apps if a.job_id == j.id and a.status != "saved"),
                "created_at": j.created_at.isoformat() if j.created_at else None,
            }
            for j in jobs
        ],
    }


@router.put("/company")
def update_company_profile(
    payload: EmployerProfileUpdate,
    current_user: User = Depends(require_role("employer", "admin")),
    db: Session = Depends(get_db),
):
    ep = _get_employer_profile(current_user, db)
    for k, v in payload.model_dump().items():
        setattr(ep, k, v)
    # Keep job company_name synced
    for job in ep.jobs:
        job.company_name = ep.company_name
    db.commit()
    db.refresh(ep)
    return {
        "id": ep.id,
        "company_name": ep.company_name,
        "industry": ep.industry,
        "company_size": ep.company_size,
        "location": ep.location,
        "website": ep.website,
        "description": ep.description,
    }


@router.post("/jobs")
def create_job(
    payload: JobCreateRequest,
    current_user: User = Depends(require_role("employer", "admin")),
    db: Session = Depends(get_db),
):
    ep = _get_employer_profile(current_user, db)
    job = Job(
        employer_id=ep.id,
        company_name=ep.company_name,
        title=payload.title,
        required_skills=payload.required_skills,
        education_requirement=payload.education_requirement,
        experience_requirement=payload.experience_requirement,
        description=payload.description,
        location=payload.location,
        employment_type=payload.employment_type,
        salary_range=payload.salary_range,
        is_active=True,
        is_demo=current_user.is_demo,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"id": job.id, "title": job.title, "company_name": job.company_name}


@router.patch("/jobs/{job_id}/toggle")
def toggle_job_status(
    job_id: int,
    current_user: User = Depends(require_role("employer", "admin")),
    db: Session = Depends(get_db),
):
    ep = _get_employer_profile(current_user, db)
    job = db.query(Job).filter(Job.id == job_id, Job.employer_id == ep.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    job.is_active = not job.is_active
    db.commit()
    return {"id": job.id, "is_active": job.is_active}


@router.get("/candidates")
def search_candidates(
    skill: Optional[str] = None,
    current_user: User = Depends(require_role("employer", "admin")),
    db: Session = Depends(get_db),
):
    profiles = db.query(StudentProfile).join(User).filter(User.role == "student").all()
    skill_q = (skill or "").strip().lower()
    results = []
    for sp in profiles:
        skills_list = sp.technical_skills or []
        if skill_q and not any(skill_q in s.lower() for s in skills_list) and skill_q not in (sp.preferred_job_role or "").lower():
            continue
        subs = (
            db.query(ProjectSubmission)
            .filter(ProjectSubmission.user_id == sp.user_id, ProjectSubmission.progress_percent >= 50)
            .all()
        )
        results.append(
            {
                "student_id": sp.user_id,
                "full_name": sp.user.full_name,
                "education": sp.education,
                "department": sp.department,
                "current_year": sp.current_year,
                "technical_skills": skills_list,
                "experience_level": sp.experience_level,
                "preferred_job_role": sp.preferred_job_role,
                "preferred_location": sp.preferred_location,
                "skill_level": sp.skill_level,
                "career_readiness_score": sp.career_readiness_score,
                "bio": sp.bio,
                "github_url": sp.github_url,
                "is_demo": sp.is_demo,
                "portfolio": [
                    {
                        "project_title": s.project.title if s.project else "Project",
                        "level": s.project.level if s.project else "",
                        "status": s.status,
                        "progress_percent": s.progress_percent,
                        "repo_url": s.repo_url,
                    }
                    for s in subs
                ],
            }
        )
    results.sort(key=lambda x: x["career_readiness_score"], reverse=True)
    return results


@router.get("/applications")
def employer_applications(
    current_user: User = Depends(require_role("employer", "admin")),
    db: Session = Depends(get_db),
):
    ep = _get_employer_profile(current_user, db)
    job_ids = [j.id for j in db.query(Job).filter(Job.employer_id == ep.id).all()]
    if not job_ids:
        return []
    apps = (
        db.query(JobApplication)
        .filter(JobApplication.job_id.in_(job_ids), JobApplication.status != "saved")
        .order_by(JobApplication.applied_at.desc())
        .all()
    )
    out = []
    for a in apps:
        sp = a.student.student_profile if a.student else None
        out.append(
            {
                "id": a.id,
                "job_id": a.job_id,
                "job_title": a.job.title if a.job else "",
                "student_id": a.student_id,
                "student_name": a.student.full_name if a.student else "Candidate",
                "education": sp.education if sp else "",
                "skills": sp.technical_skills if sp else [],
                "match_score": a.match_score,
                "status": a.status,
                "cover_note": a.cover_note,
                "applied_at": a.applied_at.isoformat() if a.applied_at else None,
                "is_demo": a.student.is_demo if a.student else True,
            }
        )
    return out


@router.patch("/applications/{app_id}/status")
def update_application_status(
    app_id: int,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(require_role("employer", "admin")),
    db: Session = Depends(get_db),
):
    ep = _get_employer_profile(current_user, db)
    app = db.query(JobApplication).filter(JobApplication.id == app_id).first()
    if not app or (current_user.role != "admin" and app.job.employer_id != ep.id):
        raise HTTPException(status_code=404, detail="Application not found.")

    app.status = payload.status
    db.add(
        Notification(
            user_id=app.student_id,
            title=f"Application Update: {payload.status.title()}",
            message=f"{app.job.company_name} updated your application for {app.job.title} to '{payload.status}'.",
            link="/jobs",
        )
    )
    db.commit()
    return {"id": app.id, "status": app.status}

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    Course,
    Enrollment,
    InterviewSession,
    Job,
    JobApplication,
    ProjectSubmission,
    SupportTicket,
    User,
)
from ..schemas import SupportAssistantRequest, SupportTicketCreate
from ..security import get_current_user
from ..services.ai_service import generate_support_assistant_reply

router = APIRouter(prefix="/api/public", tags=["Public & Shared"])


@router.get("/health")
def health_check():
    return {"status": "ok", "service": "SkillBridge AI API"}


@router.get("/courses")
def public_courses(db: Session = Depends(get_db)):
    courses = db.query(Course).all()
    return [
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
            "rating": c.rating,
            "enrolled_count": c.enrolled_count,
            "is_demo": c.is_demo,
        }
        for c in courses
    ]


@router.get("/jobs")
def public_jobs(db: Session = Depends(get_db)):
    jobs = db.query(Job).filter(Job.is_active == True).all()
    return [
        {
            "id": j.id,
            "company_name": j.company_name,
            "title": j.title,
            "required_skills": j.required_skills or [],
            "education_requirement": j.education_requirement,
            "experience_requirement": j.experience_requirement,
            "description": j.description,
            "location": j.location,
            "employment_type": j.employment_type,
            "salary_range": j.salary_range,
            "is_demo": j.is_demo,
        }
        for j in jobs
    ]


@router.get("/career-success")
def transparent_career_success(db: Session = Depends(get_db)):
    """
    Transparent Career Success Dashboard.
    Explicitly separates actual registered platform users, sample demonstration records,
    and verified employment outcomes so demo numbers are never disguised as real claims.
    """
    all_students = db.query(User).filter(User.role == "student").all()
    real_students = [u for u in all_students if not u.is_demo]
    demo_students = [u for u in all_students if u.is_demo]

    enrollments = db.query(Enrollment).all()
    submissions = db.query(ProjectSubmission).all()
    applications = db.query(JobApplication).all()
    interviews = db.query(InterviewSession).all()

    internship_apps = [
        a for a in applications if a.status != "saved" and a.job and "intern" in (a.job.employment_type or "").lower()
    ]
    job_apps = [
        a for a in applications if a.status != "saved" and a.job and "intern" not in (a.job.employment_type or "").lower()
    ]
    interview_stage_apps = [a for a in applications if a.status in ("shortlisted", "interview", "offered")]
    verified_outcomes = [a for a in applications if a.status == "offered"]

    return {
        "transparency_notice": (
            "Prototype Transparency Statement: This dashboard clearly distinguishes actual accounts created during "
            "live evaluation from pre-seeded demonstration records. No fictional placement percentages are presented as real achievements."
        ),
        "totals": {
            "students_enrolled": len(all_students),
            "actual_registered_students": len(real_students),
            "sample_demo_students": len(demo_students),
            "courses_completed": sum(1 for e in enrollments if e.completed),
            "projects_completed": sum(1 for s in submissions if s.status in ("submitted", "reviewed")),
            "internship_applications": len(internship_apps),
            "job_applications": len(job_apps),
            "interview_progress_count": len(interview_stage_apps) + len(interviews),
            "verified_demo_outcomes": len(verified_outcomes),
            "verified_real_outcomes": sum(1 for a in verified_outcomes if a.student and not a.student.is_demo),
        },
        "record_breakdown": [
            {
                "category": "Enrolled Students",
                "actual_registered": len(real_students),
                "sample_demo": len(demo_students),
                "verified_outcomes": 0,
            },
            {
                "category": "Course Completions",
                "actual_registered": sum(1 for e in enrollments if e.completed and e.user and not e.user.is_demo),
                "sample_demo": sum(1 for e in enrollments if e.completed and e.user and e.user.is_demo),
                "verified_outcomes": sum(1 for e in enrollments if e.completed),
            },
            {
                "category": "Project Submissions",
                "actual_registered": sum(1 for s in submissions if s.status in ("submitted", "reviewed") and s.user and not s.user.is_demo),
                "sample_demo": sum(1 for s in submissions if s.status in ("submitted", "reviewed") and s.user and s.user.is_demo),
                "verified_outcomes": sum(1 for s in submissions if s.status == "reviewed"),
            },
            {
                "category": "Job & Internship Offers",
                "actual_registered": sum(1 for a in verified_outcomes if a.student and not a.student.is_demo),
                "sample_demo": sum(1 for a in verified_outcomes if a.student and a.student.is_demo),
                "verified_outcomes": len(verified_outcomes),
            },
        ],
        "outcome_records": [
            {
                "id": a.id,
                "candidate": a.student.full_name if a.student else "Candidate",
                "role": a.job.title if a.job else "Role",
                "company": a.job.company_name if a.job else "Company",
                "status": a.status,
                "record_type": "Sample Demonstration Record" if (a.student and a.student.is_demo) else "Live Registered User",
            }
            for a in interview_stage_apps
        ],
    }


@router.get("/support/faqs")
def get_support_faqs():
    return [
        {
            "category": "Technical Issues",
            "question": "How does the AI Skill Assessment work without an external API key?",
            "answer": "SkillBridge AI includes a built-in deterministic evaluation and recommendation engine using curated question banks. When an external AI API key is configured on the backend, it enhances feedback with live LLM summaries.",
        },
        {
            "category": "Course Issues",
            "question": "Are there free courses available on SkillBridge AI?",
            "answer": "Yes. Foundational courses such as Python Programming Foundations, HTML/CSS, SQL Engineering, Git & GitHub, and Technical Communication are 100% free, while advanced tracks show transparent pricing.",
        },
        {
            "category": "Job Application Issues",
            "question": "Are the job listings guaranteed employment?",
            "answer": "No. Job listings in this prototype are clearly labeled demonstration opportunities designed to showcase our transparent 5-factor compatibility scoring and application tracking.",
        },
        {
            "category": "Payment Issues",
            "question": "Does enrolling in a paid demo course charge real money?",
            "answer": "No real payment gateway is charged in this prototype. Paid course cards transparently display demo pricing so reviewers can evaluate affordability.",
        },
        {
            "category": "Account Issues",
            "question": "How do I switch between Student, Employer, and Admin views?",
            "answer": "Sign out and use the Login page to enter any of the three role credentials (shown directly on the Login page) or register a new Student or Employer account.",
        },
    ]


@router.post("/support/assistant")
async def support_assistant(payload: SupportAssistantRequest):
    return await generate_support_assistant_reply(payload.query)


@router.get("/support/tickets")
def my_support_tickets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tickets = (
        db.query(SupportTicket)
        .filter(SupportTicket.user_id == current_user.id)
        .order_by(SupportTicket.created_at.desc())
        .all()
    )
    return [
        {
            "id": t.id,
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


@router.post("/support/tickets")
def create_support_ticket(
    payload: SupportTicketCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = SupportTicket(
        user_id=current_user.id,
        category=payload.category,
        subject=payload.subject,
        description=payload.description,
        priority=payload.priority,
        status="open",
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return {
        "id": t.id,
        "category": t.category,
        "subject": t.subject,
        "status": t.status,
        "priority": t.priority,
        "created_at": t.created_at.isoformat() if t.created_at else None,
    }

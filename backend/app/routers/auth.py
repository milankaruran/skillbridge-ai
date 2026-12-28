from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import EmployerProfile, Notification, StudentProfile, User
from ..schemas import LoginRequest, RegisterRequest, StudentProfileUpdate
from ..security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _compute_profile_completion(sp: StudentProfile) -> int:
    checks = [
        bool(sp.education),
        bool(sp.department),
        bool(sp.current_year),
        bool(sp.technical_skills and len(sp.technical_skills) >= 3),
        bool(sp.career_interests and len(sp.career_interests) >= 1),
        bool(sp.preferred_job_role),
        bool(sp.preferred_location),
        bool(sp.bio),
    ]
    return round((sum(checks) / len(checks)) * 100)


def _serialize_user(user: User) -> dict:
    data = {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "is_demo": user.is_demo,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }
    if user.role == "student" and user.student_profile:
        sp = user.student_profile
        data["student_profile"] = {
            "id": sp.id,
            "education": sp.education,
            "department": sp.department,
            "current_year": sp.current_year,
            "technical_skills": sp.technical_skills or [],
            "career_interests": sp.career_interests or [],
            "experience_level": sp.experience_level,
            "preferred_job_role": sp.preferred_job_role,
            "preferred_location": sp.preferred_location,
            "bio": sp.bio,
            "phone": sp.phone,
            "github_url": sp.github_url,
            "linkedin_url": sp.linkedin_url,
            "profile_completion": sp.profile_completion,
            "skill_level": sp.skill_level,
            "career_readiness_score": sp.career_readiness_score,
            "learning_credits": sp.learning_credits or 0,
            "availability": sp.availability or "Weekends",
        }
    elif user.role == "employer" and user.employer_profile:
        ep = user.employer_profile
        data["employer_profile"] = {
            "id": ep.id,
            "company_name": ep.company_name,
            "industry": ep.industry,
            "company_size": ep.company_size,
            "location": ep.location,
            "website": ep.website,
            "description": ep.description,
            "logo_color": ep.logo_color,
            "verified": ep.verified,
        }
    return data


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role=payload.role,
        is_demo=False,
    )
    db.add(user)
    db.flush()

    if payload.role == "student":
        sp = StudentProfile(
            user_id=user.id,
            education=payload.education or "B.Tech Computer Science",
            preferred_job_role=payload.preferred_job_role or "Junior Full-Stack Developer",
            technical_skills=["Python", "HTML", "CSS"],
            career_interests=["Software Development"],
            profile_completion=55,
            skill_level="Developing",
            career_readiness_score=50,
            is_demo=False,
        )
        db.add(sp)
        db.add(
            Notification(
                user_id=user.id,
                title="Welcome to SkillBridge AI!",
                message="Complete your AI Skill Assessment to unlock personalized course, project, and job recommendations.",
                link="/assessment",
            )
        )
    elif payload.role == "employer":
        ep = EmployerProfile(
            user_id=user.id,
            company_name=payload.company_name or f"{payload.full_name}'s Company",
            industry="Technology",
            location="Remote",
            verified=True,
            is_demo=False,
        )
        db.add(ep)

    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated. Contact support.")
    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.put("/profile")
def update_student_profile(
    payload: StudentProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "student" or not current_user.student_profile:
        raise HTTPException(status_code=403, detail="Only students can update a student profile.")

    if payload.full_name:
        current_user.full_name = payload.full_name.strip()

    sp = current_user.student_profile
    update_fields = payload.model_dump(exclude_unset=True, exclude={"full_name"})
    for key, val in update_fields.items():
        setattr(sp, key, val)

    sp.profile_completion = _compute_profile_completion(sp)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@router.get("/notifications")
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "link": n.link,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat() if n.created_at else None,
        }
        for n in items
    ]


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = (
        db.query(Notification)
        .filter(Notification.id == notif_id, Notification.user_id == current_user.id)
        .first()
    )
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return {"ok": True}

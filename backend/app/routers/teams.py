from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    Project,
    ProjectTeam,
    ProjectTeamMember,
    SkillSwapListing,
    StudentProfile,
    User,
)
from ..schemas import (
    ProjectTeamSaveRequest,
    ProjectTeamUpdateRequest,
    TeamRecommendRequest,
)
from ..security import require_role
from ..services.team_formation_service import evaluate_team_coverage, recommend_team

router = APIRouter(prefix="/api/teams", tags=["AI Team Formation Lab"])


def _build_candidate_pool(db: Session) -> List[dict]:
    students = (
        db.query(User)
        .join(StudentProfile)
        .filter(User.role == "student", User.is_active == True)
        .all()
    )
    swap_listings = db.query(SkillSwapListing).filter(SkillSwapListing.is_active == True).all()
    learn_by_user = {}
    for sl in swap_listings:
        learn_by_user.setdefault(sl.user_id, []).append(sl.learn_skill)

    pool = []
    for stu in students:
        sp = stu.student_profile
        pool.append(
            {
                "user_id": stu.id,
                "full_name": stu.full_name,
                "education": sp.education or "",
                "experience_level": sp.experience_level or "Beginner",
                "preferred_job_role": sp.preferred_job_role or "Software Developer",
                "availability": sp.availability or "Weekends",
                "technical_skills": sp.technical_skills or [],
                "career_interests": sp.career_interests or [],
                "career_readiness_score": sp.career_readiness_score or 50,
                "swap_learn_skills": learn_by_user.get(stu.id, []),
            }
        )
    return pool


def _serialize_team(team: ProjectTeam, current_user_id: int) -> dict:
    return {
        "id": team.id,
        "creator_id": team.creator_id,
        "creator_name": team.creator.full_name if team.creator else "Student",
        "is_owner": team.creator_id == current_user_id,
        "project_id": team.project_id,
        "project_title": team.project_title,
        "team_name": team.team_name,
        "description": team.description or "",
        "required_skills": team.required_skills or [],
        "covered_skills": team.covered_skills or [],
        "missing_skills": team.missing_skills or [],
        "schedule": team.schedule,
        "learning_goal": team.learning_goal or "",
        "coverage_score": team.coverage_score,
        "matching_mode": team.matching_mode,
        "ai_summary": team.ai_summary or "",
        "is_demo": team.is_demo,
        "created_at": team.created_at.isoformat() if team.created_at else None,
        "members": [
            {
                "id": m.id,
                "user_id": m.user_id,
                "full_name": m.user.full_name if m.user else "Member",
                "education": m.user.student_profile.education if m.user and m.user.student_profile else "",
                "availability": m.user.student_profile.availability if m.user and m.user.student_profile else "Weekends",
                "technical_skills": m.user.student_profile.technical_skills if m.user and m.user.student_profile else [],
                "assigned_role": m.assigned_role,
                "matched_skills": m.matched_skills or [],
                "complementary_skills": m.complementary_skills or [],
                "compatibility_score": m.compatibility_score,
                "explanation": m.explanation or "",
            }
            for m in team.members
        ],
    }


@router.get("/projects")
def list_team_projects(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    projects = db.query(Project).order_by(Project.id.asc()).all()
    return [
        {
            "id": p.id,
            "title": p.title,
            "level": p.level,
            "category": p.category,
            "description": p.description,
            "required_skills": p.required_skills or [],
            "estimated_duration": p.estimated_duration,
        }
        for p in projects
    ]


@router.get("/candidates")
def list_team_candidates(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    return _build_candidate_pool(db)


@router.post("/recommend")
async def generate_team_recommendation(
    payload: TeamRecommendRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    project_title = (payload.project_title or "").strip()
    description = (payload.description or "").strip()
    required_skills = [s.strip() for s in payload.required_skills if s and s.strip()]

    if payload.project_id:
        proj = db.query(Project).filter(Project.id == payload.project_id).first()
        if not proj:
            raise HTTPException(status_code=404, detail="Selected project not found.")
        if not project_title:
            project_title = proj.title
        if not description:
            description = proj.description
        if not required_skills:
            required_skills = proj.required_skills or []

    if not project_title:
        raise HTTPException(status_code=400, detail="Please select a project or provide a project title.")
    if not required_skills:
        raise HTTPException(status_code=400, detail="Please specify at least one required skill.")

    candidates = _build_candidate_pool(db)
    rec = await recommend_team(
        creator_id=current_user.id,
        project_title=project_title,
        description=description,
        required_skills=required_skills,
        schedule=payload.schedule,
        team_size=payload.team_size,
        learning_goal=(payload.learning_goal or "").strip(),
        candidates=candidates,
        exclude_user_ids=payload.exclude_user_ids,
        variation_seed=payload.variation_seed,
    )
    rec["project_id"] = payload.project_id
    return rec


@router.get("")
def list_saved_teams(
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    teams = db.query(ProjectTeam).order_by(ProjectTeam.updated_at.desc()).all()
    if current_user.role == "admin":
        visible = teams
    else:
        visible = [
            t
            for t in teams
            if t.creator_id == current_user.id
            or t.is_demo
            or any(m.user_id == current_user.id for m in t.members)
        ]
    return [_serialize_team(t, current_user.id) for t in visible]


@router.post("", status_code=status.HTTP_201_CREATED)
def save_team(
    payload: ProjectTeamSaveRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    user_ids = [m.user_id for m in payload.members]
    if len(set(user_ids)) != len(user_ids):
        raise HTTPException(status_code=400, detail="Duplicate team members are not allowed.")

    users_map = {
        u.id: u
        for u in db.query(User).filter(User.id.in_(user_ids), User.role == "student").all()
    }
    if len(users_map) != len(user_ids):
        raise HTTPException(status_code=400, detail="One or more selected team members do not exist.")

    skill_lists = [
        (users_map[uid].student_profile.technical_skills if users_map[uid].student_profile else [])
        for uid in user_ids
    ]
    covered, missing, coverage_score = evaluate_team_coverage(payload.required_skills, skill_lists)

    team = ProjectTeam(
        creator_id=current_user.id,
        project_id=payload.project_id,
        project_title=payload.project_title.strip(),
        team_name=payload.team_name.strip(),
        description=(payload.description or "").strip(),
        required_skills=payload.required_skills,
        covered_skills=covered,
        missing_skills=missing,
        schedule=payload.schedule.strip(),
        learning_goal=(payload.learning_goal or "").strip(),
        coverage_score=coverage_score,
        matching_mode=payload.matching_mode,
        ai_summary=(payload.ai_summary or "").strip(),
        is_demo=False,
    )
    db.add(team)
    db.flush()

    for m in payload.members:
        db.add(
            ProjectTeamMember(
                team_id=team.id,
                user_id=m.user_id,
                assigned_role=m.assigned_role.strip(),
                matched_skills=m.matched_skills,
                complementary_skills=m.complementary_skills,
                compatibility_score=m.compatibility_score,
                explanation=(m.explanation or "").strip(),
            )
        )

    db.commit()
    db.refresh(team)
    return _serialize_team(team, current_user.id)


@router.put("/{team_id}")
def update_saved_team(
    team_id: int,
    payload: ProjectTeamUpdateRequest,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    team = db.query(ProjectTeam).filter(ProjectTeam.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Saved team not found.")
    if team.creator_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the team creator can modify this team.")

    if payload.team_name:
        team.team_name = payload.team_name.strip()
    if payload.schedule:
        team.schedule = payload.schedule.strip()
    if payload.learning_goal is not None:
        team.learning_goal = payload.learning_goal.strip()

    if payload.members is not None:
        if not payload.members:
            raise HTTPException(status_code=400, detail="Team must include at least 1 member.")
        user_ids = [m.user_id for m in payload.members]
        if len(set(user_ids)) != len(user_ids):
            raise HTTPException(status_code=400, detail="Duplicate team members are not allowed.")
        users_map = {
            u.id: u
            for u in db.query(User).filter(User.id.in_(user_ids), User.role == "student").all()
        }
        if len(users_map) != len(user_ids):
            raise HTTPException(status_code=400, detail="One or more selected members were not found.")

        db.query(ProjectTeamMember).filter(ProjectTeamMember.team_id == team.id).delete()
        db.flush()
        for m in payload.members:
            db.add(
                ProjectTeamMember(
                    team_id=team.id,
                    user_id=m.user_id,
                    assigned_role=m.assigned_role.strip(),
                    matched_skills=m.matched_skills,
                    complementary_skills=m.complementary_skills,
                    compatibility_score=m.compatibility_score,
                    explanation=(m.explanation or "").strip(),
                )
            )
        skill_lists = [
            (users_map[uid].student_profile.technical_skills if users_map[uid].student_profile else [])
            for uid in user_ids
        ]
        covered, missing, coverage_score = evaluate_team_coverage(team.required_skills or [], skill_lists)
        team.covered_skills = covered
        team.missing_skills = missing
        team.coverage_score = coverage_score

    db.commit()
    db.refresh(team)
    return _serialize_team(team, current_user.id)


@router.delete("/{team_id}")
def delete_saved_team(
    team_id: int,
    current_user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    team = db.query(ProjectTeam).filter(ProjectTeam.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Saved team not found.")
    if team.creator_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the team creator can delete this team.")
    db.delete(team)
    db.commit()
    return {"ok": True}

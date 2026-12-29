from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    role: str = Field(default="student", pattern="^(student|employer)$")
    company_name: Optional[str] = None
    education: Optional[str] = None
    preferred_job_role: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class StudentProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    education: Optional[str] = None
    department: Optional[str] = None
    current_year: Optional[str] = None
    technical_skills: Optional[List[str]] = None
    career_interests: Optional[List[str]] = None
    experience_level: Optional[str] = None
    preferred_job_role: Optional[str] = None
    preferred_location: Optional[str] = None
    bio: Optional[str] = None
    phone: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    availability: Optional[str] = None


class AssessmentStartRequest(BaseModel):
    name: str
    education: str
    department: str
    current_year: str
    technical_skills: List[str]
    career_interests: List[str]
    experience_level: str
    preferred_job_role: str


class AssessmentAnswerItem(BaseModel):
    question_id: int
    selected_option: int


class AssessmentSubmitRequest(BaseModel):
    assessment_id: int
    answers: List[AssessmentAnswerItem]


class ProjectProgressUpdate(BaseModel):
    completed_steps: List[int]
    repo_url: Optional[str] = ""
    live_url: Optional[str] = ""
    notes: Optional[str] = ""
    submit: bool = False


class JobCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    required_skills: List[str]
    education_requirement: str = "Bachelor's in CS or related field"
    experience_requirement: str = "0-1 years / Fresher"
    description: str = Field(min_length=10)
    location: str = "Remote"
    employment_type: str = "Full-Time"
    salary_range: str = "₹4 - 6 LPA (Demo)"


class JobApplyRequest(BaseModel):
    cover_note: Optional[str] = ""
    action: str = Field(default="applied", pattern="^(saved|applied)$")


class ApplicationStatusUpdate(BaseModel):
    status: str = Field(pattern="^(saved|applied|shortlisted|interview|offered|rejected)$")


class ResumeUpsertRequest(BaseModel):
    id: Optional[int] = None
    title: str = "My Primary Resume"
    template: str = Field(default="modern", pattern="^(modern|executive|minimal)$")
    personal_info: Dict[str, Any] = Field(default_factory=dict)
    education: List[Dict[str, Any]] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    projects: List[Dict[str, Any]] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    experience: List[Dict[str, Any]] = Field(default_factory=list)
    achievements: List[str] = Field(default_factory=list)
    ai_summary: Optional[str] = None


class InterviewSubmitRequest(BaseModel):
    category: str
    mode: str = Field(default="practice", pattern="^(practice|mock)$")
    answers: List[Dict[str, Any]]


class CourseCreateRequest(BaseModel):
    title: str
    category: str
    level: str = "Beginner"
    instructor: str = "SkillBridge Faculty"
    duration: str = "6 hours"
    price: float = 0.0
    is_free: bool = True
    description: str
    video_url: Optional[str] = ""
    skills_taught: List[str] = Field(default_factory=list)


class ModuleVideoUpdateItem(BaseModel):
    module_id: int
    video_url: Optional[str] = ""
    video_title: Optional[str] = None


class CourseVideosUpdateRequest(BaseModel):
    video_url: Optional[str] = None
    modules: List[ModuleVideoUpdateItem] = Field(default_factory=list)


class VideoProgressUpdateRequest(BaseModel):
    watched_seconds: float = Field(ge=0)
    duration_seconds: float = Field(ge=0)


class ProjectCreateRequest(BaseModel):
    title: str
    level: str = Field(pattern="^(beginner|intermediate|advanced)$")
    category: str = "Full-Stack"
    description: str
    required_skills: List[str] = Field(default_factory=list)
    estimated_duration: str = "2 weeks"
    learning_objectives: List[str] = Field(default_factory=list)
    steps: List[str] = Field(default_factory=list)


class EmployerProfileUpdate(BaseModel):
    company_name: str
    industry: str = "Technology & AI"
    company_size: str = "50-200 employees"
    location: str = "Bengaluru, India"
    website: Optional[str] = ""
    description: Optional[str] = ""


class SupportTicketCreate(BaseModel):
    category: str
    subject: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=5)
    priority: str = Field(default="normal", pattern="^(low|normal|high)$")


class SupportTicketAdminUpdate(BaseModel):
    status: str = Field(pattern="^(open|in_progress|resolved)$")
    admin_reply: Optional[str] = None


class SupportAssistantRequest(BaseModel):
    query: str = Field(min_length=2)


class ProjectReviewRequest(BaseModel):
    feedback: str
    status: str = Field(default="reviewed", pattern="^(in_progress|submitted|reviewed)$")


# ---------------------------------------------------------
# SKILL SWAP MARKETPLACE SCHEMAS
# ---------------------------------------------------------
class SkillSwapListingCreate(BaseModel):
    teach_skill: str = Field(min_length=1, max_length=120)
    teach_level: str = Field(default="Intermediate", pattern="^(Beginner|Intermediate|Advanced)$")
    learn_skill: str = Field(min_length=1, max_length=120)
    learn_level: str = Field(default="Beginner", pattern="^(Beginner|Intermediate|Advanced)$")
    availability: str = Field(default="Weekends", max_length=80)
    session_format: str = Field(default="1-on-1 Video", max_length=80)
    description: Optional[str] = ""


class SkillSwapListingUpdate(BaseModel):
    teach_skill: Optional[str] = Field(default=None, min_length=1, max_length=120)
    teach_level: Optional[str] = Field(default=None, pattern="^(Beginner|Intermediate|Advanced)$")
    learn_skill: Optional[str] = Field(default=None, min_length=1, max_length=120)
    learn_level: Optional[str] = Field(default=None, pattern="^(Beginner|Intermediate|Advanced)$")
    availability: Optional[str] = Field(default=None, max_length=80)
    session_format: Optional[str] = Field(default=None, max_length=80)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class SkillExchangeProposeRequest(BaseModel):
    listing_id: int
    offered_skill: str = Field(min_length=1, max_length=120)
    proposed_schedule: str = Field(default="Weekends", max_length=120)
    message: Optional[str] = ""


# ---------------------------------------------------------
# AI TEAM FORMATION LAB SCHEMAS
# ---------------------------------------------------------
class TeamRecommendRequest(BaseModel):
    project_id: Optional[int] = None
    project_title: Optional[str] = None
    description: Optional[str] = ""
    required_skills: List[str] = Field(default_factory=list)
    schedule: str = Field(default="Weekends", max_length=100)
    team_size: int = Field(default=4, ge=2, le=6)
    learning_goal: Optional[str] = ""
    exclude_user_ids: List[int] = Field(default_factory=list)
    variation_seed: int = Field(default=0, ge=0)


class TeamMemberSaveItem(BaseModel):
    user_id: int
    assigned_role: str = Field(min_length=1, max_length=120)
    matched_skills: List[str] = Field(default_factory=list)
    complementary_skills: List[str] = Field(default_factory=list)
    compatibility_score: int = Field(default=75, ge=0, le=100)
    explanation: Optional[str] = ""


class ProjectTeamSaveRequest(BaseModel):
    project_id: Optional[int] = None
    project_title: str = Field(min_length=2, max_length=200)
    team_name: str = Field(min_length=2, max_length=180)
    description: Optional[str] = ""
    required_skills: List[str] = Field(default_factory=list)
    schedule: str = Field(default="Weekends", max_length=100)
    learning_goal: Optional[str] = ""
    matching_mode: str = Field(default="transparent_algorithm")
    ai_summary: Optional[str] = ""
    members: List[TeamMemberSaveItem] = Field(min_length=1, max_length=8)


class ProjectTeamUpdateRequest(BaseModel):
    team_name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    schedule: Optional[str] = Field(default=None, max_length=100)
    learning_goal: Optional[str] = None
    members: Optional[List[TeamMemberSaveItem]] = None


# ---------------------------------------------------------
# VIDEO-BASED MODULE QUIZ SCHEMAS
# ---------------------------------------------------------
class ModuleQuizQuestionSchema(BaseModel):
    id: Optional[str] = None
    question: str = Field(min_length=10, max_length=600)
    options: List[str] = Field(min_length=4, max_length=4)
    correct_option: int = Field(ge=0, le=3)
    explanation: str = Field(min_length=8, max_length=800)
    timestamp_label: Optional[str] = None
    timestamp_seconds: Optional[int] = Field(default=None, ge=0)
    category: str = Field(default="concept", pattern="^(concept|application|understanding)$")


class ModuleQuizSubmitRequest(BaseModel):
    answers: Dict[str, int] = Field(default_factory=dict)


class AdminModuleQuizUpdateRequest(BaseModel):
    video_url: Optional[str] = None
    video_title: Optional[str] = None
    transcript: Optional[str] = None
    reading: Optional[str] = None
    question_count: Optional[int] = Field(default=None, ge=5, le=10)
    passing_score: Optional[int] = Field(default=None, ge=10, le=100)
    status: Optional[str] = Field(default=None, pattern="^(approved|draft|needs_transcript)$")
    questions: Optional[List[ModuleQuizQuestionSchema]] = None


class AdminModuleQuizGenerateRequest(BaseModel):
    transcript: Optional[str] = None
    reading: Optional[str] = None
    question_count: int = Field(default=5, ge=5, le=10)
    passing_score: Optional[int] = Field(default=None, ge=10, le=100)
    force_regenerate: bool = True
    fetch_captions: bool = True

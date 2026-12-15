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
    skills_taught: List[str] = Field(default_factory=list)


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

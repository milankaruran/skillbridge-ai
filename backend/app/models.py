from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    role = Column(String(30), nullable=False, default="student")  # student, employer, admin
    is_active = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)

    student_profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    employer_profile = relationship("EmployerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    enrollments = relationship("Enrollment", back_populates="user", cascade="all, delete-orphan")
    assessments = relationship("SkillAssessment", back_populates="user", cascade="all, delete-orphan")
    assessment_results = relationship("AssessmentResult", back_populates="user", cascade="all, delete-orphan")
    project_submissions = relationship("ProjectSubmission", back_populates="user", cascade="all, delete-orphan")
    job_applications = relationship("JobApplication", back_populates="student", cascade="all, delete-orphan")
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    interview_sessions = relationship("InterviewSession", back_populates="user", cascade="all, delete-orphan")
    support_tickets = relationship("SupportTicket", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    education = Column(String(180), default="B.Tech Computer Science")
    department = Column(String(120), default="Computer Science & Engineering")
    current_year = Column(String(40), default="3rd Year")
    technical_skills = Column(JSON, default=list)
    career_interests = Column(JSON, default=list)
    experience_level = Column(String(60), default="Beginner")
    preferred_job_role = Column(String(120), default="Full-Stack Developer")
    preferred_location = Column(String(120), default="Remote / Bengaluru")
    bio = Column(Text, default="")
    phone = Column(String(40), default="")
    github_url = Column(String(255), default="")
    linkedin_url = Column(String(255), default="")
    profile_completion = Column(Integer, default=45)
    skill_level = Column(String(40), default="Developing")
    career_readiness_score = Column(Integer, default=52)
    is_demo = Column(Boolean, default=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="student_profile")


class EmployerProfile(Base):
    __tablename__ = "employer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    company_name = Column(String(180), nullable=False)
    industry = Column(String(120), default="Technology & AI")
    company_size = Column(String(60), default="50-200 employees")
    location = Column(String(120), default="Bengaluru, India")
    website = Column(String(255), default="")
    description = Column(Text, default="")
    logo_color = Column(String(30), default="#0D9488")
    verified = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="employer_profile")
    jobs = relationship("Job", back_populates="employer", cascade="all, delete-orphan")


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False)
    level = Column(String(40), default="Beginner")
    instructor = Column(String(120), default="SkillBridge Faculty")
    duration = Column(String(60), default="6 hours")
    price = Column(Float, default=0.0)
    is_free = Column(Boolean, default=True)
    description = Column(Text, nullable=False)
    skills_taught = Column(JSON, default=list)
    modules = Column(JSON, default=list)
    rating = Column(Float, default=4.8)
    enrolled_count = Column(Integer, default=0)
    is_demo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    enrollments = relationship("Enrollment", back_populates="course", cascade="all, delete-orphan")


class Enrollment(Base):
    __tablename__ = "enrollments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    progress_percent = Column(Integer, default=0)
    completed_lessons = Column(JSON, default=list)
    quiz_score = Column(Integer, nullable=True)
    completed = Column(Boolean, default=False)
    certificate_code = Column(String(80), nullable=True)
    enrolled_at = Column(DateTime, default=utcnow)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="enrollments")
    course = relationship("Course", back_populates="enrollments")


class SkillAssessment(Base):
    __tablename__ = "skill_assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    profile_snapshot = Column(JSON, default=dict)
    status = Column(String(30), default="in_progress")  # in_progress, completed
    started_at = Column(DateTime, default=utcnow)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="assessments")
    result = relationship("AssessmentResult", back_populates="assessment", uselist=False, cascade="all, delete-orphan")


class AssessmentQuestion(Base):
    __tablename__ = "assessment_questions"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(80), nullable=False, index=True)
    difficulty = Column(String(30), default="intermediate")
    question_text = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)
    correct_option = Column(Integer, nullable=False)
    explanation = Column(Text, default="")
    skill_tag = Column(String(80), default="General")


class AssessmentResult(Base):
    __tablename__ = "assessment_results"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("skill_assessments.id", ondelete="CASCADE"), unique=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    overall_score = Column(Integer, nullable=False)
    category_scores = Column(JSON, default=dict)
    strengths = Column(JSON, default=list)
    weaknesses = Column(JSON, default=list)
    missing_skills = Column(JSON, default=list)
    recommended_courses = Column(JSON, default=list)
    recommended_projects = Column(JSON, default=list)
    suggested_career_paths = Column(JSON, default=list)
    ai_summary = Column(Text, default="")
    created_at = Column(DateTime, default=utcnow)

    assessment = relationship("SkillAssessment", back_populates="result")
    user = relationship("User", back_populates="assessment_results")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    level = Column(String(30), nullable=False)  # beginner, intermediate, advanced
    category = Column(String(80), default="Full-Stack")
    description = Column(Text, nullable=False)
    required_skills = Column(JSON, default=list)
    estimated_duration = Column(String(60), default="2 weeks")
    learning_objectives = Column(JSON, default=list)
    steps = Column(JSON, default=list)
    is_demo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    submissions = relationship("ProjectSubmission", back_populates="project", cascade="all, delete-orphan")


class ProjectSubmission(Base):
    __tablename__ = "project_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(30), default="in_progress")  # in_progress, submitted, reviewed
    progress_percent = Column(Integer, default=0)
    completed_steps = Column(JSON, default=list)
    repo_url = Column(String(255), default="")
    live_url = Column(String(255), default="")
    notes = Column(Text, default="")
    file_name = Column(String(255), nullable=True)
    file_path = Column(String(500), nullable=True)
    admin_feedback = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
    submitted_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="project_submissions")
    project = relationship("Project", back_populates="submissions")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    employer_id = Column(Integer, ForeignKey("employer_profiles.id", ondelete="CASCADE"), nullable=False)
    company_name = Column(String(180), nullable=False)
    title = Column(String(180), nullable=False)
    required_skills = Column(JSON, default=list)
    education_requirement = Column(String(180), default="Bachelor's in CS or related field")
    experience_requirement = Column(String(120), default="0-1 years / Fresher")
    description = Column(Text, nullable=False)
    location = Column(String(120), default="Remote")
    employment_type = Column(String(60), default="Full-Time")
    salary_range = Column(String(80), default="₹4.5 - 7 LPA (Demo)")
    is_active = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    employer = relationship("EmployerProfile", back_populates="jobs")
    applications = relationship("JobApplication", back_populates="job", cascade="all, delete-orphan")


class JobApplication(Base):
    __tablename__ = "job_applications"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(30), default="applied")  # saved, applied, shortlisted, interview, offered, rejected
    match_score = Column(Integer, default=0)
    cover_note = Column(Text, default="")
    applied_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    job = relationship("Job", back_populates="applications")
    student = relationship("User", back_populates="job_applications")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(160), default="My Primary Resume")
    template = Column(String(40), default="modern")  # modern, executive, minimal
    personal_info = Column(JSON, default=dict)
    education = Column(JSON, default=list)
    skills = Column(JSON, default=list)
    projects = Column(JSON, default=list)
    certifications = Column(JSON, default=list)
    experience = Column(JSON, default=list)
    achievements = Column(JSON, default=list)
    ai_summary = Column(Text, default="")
    quality_score = Column(Integer, default=0)
    analysis = Column(JSON, default=dict)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="resumes")


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(80), nullable=False, index=True)
    question_type = Column(String(40), default="technical")  # technical, hr, aptitude, coding
    difficulty = Column(String(30), default="medium")
    question_text = Column(Text, nullable=False)
    options = Column(JSON, default=list)
    correct_option = Column(Integer, nullable=True)
    sample_answer = Column(Text, default="")
    explanation = Column(Text, default="")


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    category = Column(String(80), nullable=False)
    mode = Column(String(30), default="practice")  # practice, mock
    questions_answered = Column(Integer, default=0)
    correct_count = Column(Integer, default=0)
    score = Column(Integer, default=0)
    answers_detail = Column(JSON, default=list)
    feedback = Column(Text, default="")
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="interview_sessions")


class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    category = Column(String(80), nullable=False)
    subject = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(30), default="open")  # open, in_progress, resolved
    priority = Column(String(30), default="normal")
    admin_reply = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="support_tickets")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    link = Column(String(200), default="/dashboard")
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="notifications")

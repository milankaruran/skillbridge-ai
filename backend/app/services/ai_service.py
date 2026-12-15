import json
from typing import Any, Dict, List, Optional
import httpx

from ..config import settings


async def _call_external_ai(system_prompt: str, user_prompt: str) -> Optional[str]:
    """Call an optional OpenAI-compatible AI endpoint when AI_API_KEY is configured."""
    if not settings.AI_API_KEY:
        return None
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{settings.AI_API_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.AI_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.AI_MODEL,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.4,
                    "max_tokens": 550,
                },
            )
            if resp.status_code == 200:
                data = resp.json()
                return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None
    return None


def is_external_ai_configured() -> bool:
    return bool(settings.AI_API_KEY)


async def generate_assessment_summary(
    student_name: str,
    preferred_role: str,
    overall_score: int,
    category_scores: Dict[str, int],
    strengths: List[str],
    weaknesses: List[str],
    missing_skills: List[str],
) -> str:
    """Generate personalized assessment feedback via external AI if configured, else deterministic demo AI."""
    external = await _call_external_ai(
        "You are SkillBridge AI Career Coach. Provide concise, actionable, encouraging career guidance in 3-4 sentences.",
        json.dumps(
            {
                "student": student_name,
                "target_role": preferred_role,
                "overall_score": overall_score,
                "category_scores": category_scores,
                "strengths": strengths,
                "weaknesses": weaknesses,
                "missing_skills": missing_skills,
            }
        ),
    )
    if external:
        return external

    top_cat = ", ".join(strengths[:2]) if strengths else "foundational problem solving"
    focus_cat = ", ".join(weaknesses[:2]) if weaknesses else "system design and applied projects"
    gap_note = (
        f"Prioritize bridging {', '.join(missing_skills[:3])} through hands-on builds."
        if missing_skills
        else "Keep deepening your portfolio with intermediate and advanced capstone projects."
    )
    if overall_score >= 80:
        tier = "strong job-ready momentum"
    elif overall_score >= 60:
        tier = "solid foundational readiness"
    else:
        tier = "early-stage growth potential"

    return (
        f"Demo AI Analysis for {student_name}: With an overall score of {overall_score}% targeting {preferred_role}, "
        f"you demonstrate {tier}. Your strongest capabilities are in {top_cat}, while targeted practice in {focus_cat} "
        f"will significantly boost technical interview performance. {gap_note}"
    )


async def generate_resume_summary_and_analysis(resume_data: Dict[str, Any]) -> Dict[str, Any]:
    """Generate an AI professional summary and a transparent resume quality audit."""
    personal = resume_data.get("personal_info") or {}
    skills = resume_data.get("skills") or []
    projects = resume_data.get("projects") or []
    experience = resume_data.get("experience") or []
    education = resume_data.get("education") or []
    certifications = resume_data.get("certifications") or []
    achievements = resume_data.get("achievements") or []

    name = personal.get("full_name") or "Aspiring Technologist"
    target_role = personal.get("headline") or "Software & AI Developer"

    external = await _call_external_ai(
        "Write a crisp 3-sentence ATS-friendly professional resume summary.",
        json.dumps(
            {
                "name": name,
                "target_role": target_role,
                "skills": skills[:10],
                "projects_count": len(projects),
                "experience_count": len(experience),
            }
        ),
    )

    if external:
        summary = external
    else:
        skill_phrase = ", ".join(skills[:5]) if skills else "Python, Web Development, and Problem Solving"
        proj_phrase = (
            f"Built {len(projects)} practical project(s) including {projects[0].get('title', 'applied software solutions')}"
            if projects
            else "Actively building practical software engineering projects"
        )
        summary = (
            f"Motivated {target_role} with hands-on proficiency in {skill_phrase}. "
            f"{proj_phrase}, demonstrating strong analytical thinking and clean implementation standards. "
            f"Seeking an entry-level or internship opportunity to deliver reliable, user-centric technology solutions."
        )

    # Quality scoring rubric (100 points total)
    score = 0
    missing_sections: List[str] = []
    suggestions: List[str] = []

    if personal.get("full_name") and personal.get("email"):
        score += 15
    else:
        missing_sections.append("Complete Contact Header (Name & Email)")

    if education:
        score += 15
    else:
        missing_sections.append("Education History")
        suggestions.append("Add your degree, institution, graduation year, and GPA/percentage.")

    if len(skills) >= 5:
        score += 20
    elif len(skills) > 0:
        score += 10
        suggestions.append("List at least 5-8 relevant technical and core skills for stronger ATS keyword coverage.")
    else:
        missing_sections.append("Technical Skills")

    if len(projects) >= 2:
        score += 25
    elif len(projects) == 1:
        score += 15
        suggestions.append("Add at least 2 practical projects with measurable outcomes and tech stack tags.")
    else:
        missing_sections.append("Practical Projects")
        suggestions.append("Complete a project in the Practical Project Hub and import it directly into your resume.")

    if experience:
        score += 10
    else:
        suggestions.append("Include internships, campus tech roles, or freelance work under Experience if available.")

    if certifications:
        score += 8
    else:
        suggestions.append("Add verified course certifications (e.g., from SkillBridge Affordable Learning Hub).")

    if achievements:
        score += 7
    else:
        suggestions.append("Highlight hackathon placements, coding contest ranks, or academic honors.")

    suggested_keywords = [
        kw for kw in ["REST APIs", "Git & GitHub", "SQL", "TypeScript", "Problem Solving", "Unit Testing"]
        if kw.lower() not in {s.lower() for s in skills}
    ][:4]

    if not suggestions:
        suggestions.append("Great structure! Tailor your top 4 bullet points to match the target job description keywords.")

    return {
        "ai_summary": summary,
        "quality_score": min(100, score),
        "analysis": {
            "missing_sections": missing_sections,
            "suggestions": suggestions,
            "suggested_keywords": suggested_keywords,
            "ats_readiness": "Strong" if score >= 80 else "Moderate" if score >= 55 else "Needs Improvement",
            "mode": "external_ai" if external else "demo_intelligence",
        },
    }


async def generate_support_assistant_reply(query: str, user_role: str = "student") -> Dict[str, Any]:
    """Provide instant AI Support Assistant answers for platform questions."""
    external = await _call_external_ai(
        "You are SkillBridge AI Support Assistant. Answer concisely and guide the user to the right SkillBridge module.",
        f"User role: {user_role}. Question: {query}",
    )
    if external:
        return {"reply": external, "suggested_category": "Technical Issues", "mode": "external_ai"}

    q = query.lower()
    if any(k in q for k in ["job", "apply", "match", "employer", "intern"]):
        reply = (
            "Visit 'Smart Job Matches' to view your transparent compatibility breakdown (50% Skills, 20% Education, "
            "15% Experience, 10% Projects, 5% Location). You can save opportunities, apply with a cover note, and track "
            "live application status updates from employers. Note: Listed opportunities are demonstration roles."
        )
        cat = "Job Application Issues"
    elif any(k in q for k in ["assess", "test", "score", "skill"]):
        reply = (
            "You can take or retake the AI Skill Assessment from the 'Skill Assessment' tab in your dashboard. "
            "It evaluates Programming, Web Development, Databases, Communication, Problem Solving, and Logical Reasoning, "
            "and immediately updates your recommended courses, projects, and job matches."
        )
        cat = "Course Issues"
    elif any(k in q for k in ["project", "upload", "submit", "portfolio"]):
        reply = (
            "Open the 'Practical Projects' hub to start any Beginner, Intermediate, or Advanced project. "
            "Check off step-by-step tasks to update your completion percentage, upload a deliverable file or GitHub repo link, "
            "and submit it to build your verified digital portfolio."
        )
        cat = "Technical Issues"
    elif any(k in q for k in ["resume", "pdf", "cv"]):
        reply = (
            "Go to 'AI Resume Builder' to auto-populate your skills and completed projects, switch between Modern, Executive, "
            "and Minimal templates, run the AI Quality Audit, edit any section, and download an instant PDF."
        )
        cat = "Technical Issues"
    elif any(k in q for k in ["pay", "fee", "price", "course", "free", "certificate"]):
        reply = (
            "SkillBridge AI offers completely free foundational courses alongside low-cost advanced tracks (displayed transparently). "
            "For this prototype, demo enrollment is unlocked without real payment processing, and completing quizzes generates a demo certificate code."
        )
        cat = "Payment Issues"
    elif any(k in q for k in ["login", "password", "account", "role"]):
        reply = (
            "If you need account updates or role assistance, submit a ticket under 'Account Issues' below. "
            "For quick testing, demo credentials for Student, Employer, and Admin are available on the Login page."
        )
        cat = "Account Issues"
    else:
        reply = (
            "Thanks for reaching out to SkillBridge AI Support! For immediate guidance, explore your dashboard modules "
            "(Skill Assessment, Projects, Job Matches, Resume Builder, Interview Prep, Learning Hub), or submit a support ticket "
            "below and our support team will respond with tracking status."
        )
        cat = "Technical Issues"

    return {"reply": reply, "suggested_category": cat, "mode": "demo_intelligence"}

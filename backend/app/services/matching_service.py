from typing import Any, Dict, List


EDUCATION_LEVELS = {
    "diploma": 1,
    "bachelor": 2,
    "b.tech": 2,
    "b.e": 2,
    "b.sc": 2,
    "bca": 2,
    "m.tech": 3,
    "mca": 3,
    "m.sc": 3,
    "master": 3,
    "phd": 4,
}


def _extract_edu_rank(text: str) -> int:
    lower = (text or "").lower()
    for key, rank in EDUCATION_LEVELS.items():
        if key in lower:
            return rank
    return 2  # Default undergraduate level


def _normalize_skill(skill: str) -> str:
    return skill.strip().lower()


def compute_job_match(
    student_skills: List[str],
    student_education: str,
    student_experience_level: str,
    student_location: str,
    completed_project_skills: List[str],
    job_required_skills: List[str],
    job_education_req: str,
    job_experience_req: str,
    job_location: str,
    job_title: str,
) -> Dict[str, Any]:
    """
    Transparent compatibility score:
    - Skills compatibility: 50%
    - Education compatibility: 20%
    - Experience compatibility: 15%
    - Project relevance: 10%
    - Location preference: 5%
    """
    req_skills_clean = [s.strip() for s in (job_required_skills or []) if s.strip()]
    student_skill_set = {_normalize_skill(s) for s in (student_skills or []) if s.strip()}
    project_skill_set = {_normalize_skill(s) for s in (completed_project_skills or []) if s.strip()}
    combined_skill_set = student_skill_set | project_skill_set

    matching_skills: List[str] = []
    missing_skills: List[str] = []

    for req in req_skills_clean:
        req_norm = _normalize_skill(req)
        matched = any(req_norm == s or req_norm in s or s in req_norm for s in student_skill_set)
        if matched:
            matching_skills.append(req)
        else:
            missing_skills.append(req)

    # 1. Skills compatibility (50%)
    if req_skills_clean:
        skills_ratio = len(matching_skills) / len(req_skills_clean)
    else:
        skills_ratio = 1.0
    skills_score = round(skills_ratio * 50)

    # 2. Education compatibility (20%)
    stu_edu = _extract_edu_rank(student_education)
    job_edu = _extract_edu_rank(job_education_req)
    if stu_edu >= job_edu:
        education_score = 20
    elif stu_edu == job_edu - 1:
        education_score = 14
    else:
        education_score = 8

    # 3. Experience compatibility (15%)
    exp_lower = (student_experience_level or "beginner").lower()
    job_exp_lower = (job_experience_req or "fresher").lower()
    if any(k in job_exp_lower for k in ["fresher", "0-1", "entry", "intern", "0 - 1"]):
        experience_score = 15 if exp_lower in ["intermediate", "advanced", "experienced"] else 13
    elif "1-2" in job_exp_lower or "1+" in job_exp_lower:
        if exp_lower in ["intermediate", "advanced"]:
            experience_score = 15
        else:
            experience_score = 9
    else:
        if exp_lower == "advanced":
            experience_score = 15
        elif exp_lower == "intermediate":
            experience_score = 11
        else:
            experience_score = 6

    # 4. Project relevance (10%)
    if req_skills_clean and combined_skill_set:
        proj_hits = sum(
            1 for req in req_skills_clean
            if any(_normalize_skill(req) in p or p in _normalize_skill(req) for p in project_skill_set)
        )
        if proj_hits > 0:
            project_score = min(10, round((proj_hits / len(req_skills_clean)) * 10) + 2)
        else:
            project_score = 4 if project_skill_set else 2
    else:
        project_score = 3

    # 5. Location preference (5%)
    stu_loc = (student_location or "").lower()
    j_loc = (job_location or "").lower()
    if "remote" in j_loc or "remote" in stu_loc or not stu_loc:
        location_score = 5
    elif any(part.strip() in j_loc for part in stu_loc.replace("/", ",").split(",") if part.strip()):
        location_score = 5
    else:
        location_score = 2

    total_score = min(100, skills_score + education_score + experience_score + project_score + location_score)

    if matching_skills and not missing_skills:
        why = f"Your profile covers all required skills ({', '.join(matching_skills)}) and aligns well with {job_title}."
        action = "Tailor your AI Resume and apply with a concise project highlight."
    elif matching_skills:
        why = (
            f"You already match {len(matching_skills)} of {len(req_skills_clean)} core skills "
            f"({', '.join(matching_skills)}), giving you a {total_score}% demo compatibility fit for {job_title}."
        )
        action = f"Build hands-on experience in {', '.join(missing_skills[:2])} via a recommended project before applying."
    else:
        why = f"{job_title} matches your broader career interest track, though key technical prerequisites still need development."
        action = f"Start with foundational courses and projects covering {', '.join(missing_skills[:3])}."

    return {
        "match_score": total_score,
        "matching_skills": matching_skills,
        "missing_skills": missing_skills,
        "why_recommended": why,
        "recommended_action": action,
        "breakdown": {
            "skills": skills_score,
            "education": education_score,
            "experience": experience_score,
            "projects": project_score,
            "location": location_score,
        },
    }

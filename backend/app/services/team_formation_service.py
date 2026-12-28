import json
from typing import Any, Dict, List, Optional, Tuple

from .ai_service import _call_external_ai, is_external_ai_configured


SKILL_ALIASES: Dict[str, List[str]] = {
    "machine learning": ["scikit-learn", "ml", "tensorflow", "pytorch", "pandas"],
    "ui design": ["figma", "tailwind css", "css", "ui/ux"],
    "rest apis": ["fastapi", "spring boot", "node.js", "api integration"],
    "api integration": ["rest apis", "javascript", "react", "typescript"],
    "data visualization": ["pandas", "power bi", "excel"],
    "databases": ["sql", "postgresql", "mongodb", "database design"],
    "sql": ["postgresql", "database design"],
    "frontend": ["react", "html", "css", "javascript", "typescript", "tailwind css"],
    "backend": ["python", "fastapi", "java", "spring boot", "node.js", "sql"],
}


def _skill_matches(required_skill: str, candidate_skills: List[str]) -> bool:
    req = required_skill.strip().lower()
    if not req:
        return False
    cand_lower = [s.strip().lower() for s in candidate_skills if s and s.strip()]
    for cs in cand_lower:
        if req == cs or req in cs or cs in req:
            return True
    for alias in SKILL_ALIASES.get(req, []):
        if any(alias in cs or cs in alias for cs in cand_lower):
            return True
    return False


def evaluate_team_coverage(
    required_skills: List[str],
    member_skill_lists: List[List[str]],
) -> Tuple[List[str], List[str], int]:
    """Compute covered skills, missing skills, and overall coverage percentage."""
    clean_req = [s.strip() for s in required_skills if s and s.strip()]
    if not clean_req:
        return [], [], 100
    combined: List[str] = []
    for lst in member_skill_lists:
        combined.extend(lst or [])
    covered = [req for req in clean_req if _skill_matches(req, combined)]
    missing = [req for req in clean_req if req not in covered]
    score = round((len(covered) / len(clean_req)) * 100)
    return covered, missing, score


def _assign_role(
    matched_skills: List[str],
    complementary_skills: List[str],
    preferred_role: str,
    is_creator: bool,
) -> str:
    focus = [s.lower() for s in (complementary_skills or matched_skills)]
    joined = " ".join(focus)
    if any(k in joined for k in ["machine learning", "scikit", "pandas", "ai", "data"]):
        return "ML & Data Engineer"
    if any(k in joined for k in ["figma", "ui", "tailwind", "css", "html"]):
        return "Frontend & UI/UX Lead"
    if any(k in joined for k in ["react", "typescript", "javascript"]):
        return "Frontend Architect"
    if any(k in joined for k in ["fastapi", "spring", "java", "node", "rest", "api"]):
        return "Backend & API Lead"
    if any(k in joined for k in ["sql", "postgres", "mongo", "database"]):
        return "Database & Integration Specialist"
    if any(k in joined for k in ["docker", "aws", "linux"]):
        return "DevOps & Deployment Lead"
    if is_creator:
        return "Project Lead & Coordinator"
    return preferred_role or "Full-Stack Collaborator"


def _availability_score(candidate_avail: str, project_schedule: str) -> Tuple[int, str]:
    ca = (candidate_avail or "Weekends").strip().lower()
    ps = (project_schedule or "Weekends").strip().lower()
    if ca == ps:
        return 25, f"exact match ({candidate_avail})"
    if ca == "flexible" or ps == "flexible":
        return 21, f"flexible schedule ({candidate_avail})"
    if ("weekday" in ca and "weekday" in ps) or ("weekend" in ca and "weekend" in ps):
        return 22, f"aligned ({candidate_avail})"
    return 10, f"partial overlap ({candidate_avail} vs {project_schedule})"


def _proficiency_score(readiness: int, experience_level: str) -> int:
    exp = (experience_level or "Beginner").lower()
    base = 10 if exp == "intermediate" else 13 if exp == "advanced" else 7
    bonus = round(((readiness or 50) / 100) * 4)
    return min(15, base + bonus)


def _learning_goal_score(
    career_interests: List[str],
    preferred_role: str,
    swap_learn_skills: List[str],
    learning_goal: str,
    required_skills: List[str],
) -> Tuple[int, List[str]]:
    goal_tokens = (
        f"{learning_goal} {' '.join(required_skills)}".lower().replace(",", " ").split()
    )
    goal_set = {t.strip() for t in goal_tokens if len(t.strip()) >= 2}
    reasons: List[str] = []
    score = 4

    interests_text = f"{' '.join(career_interests or [])} {preferred_role or ''}".lower()
    matched_interests = [ci for ci in (career_interests or []) if any(w in ci.lower() for w in goal_set)]
    if matched_interests:
        score += 6
        reasons.append(f"career interest in {', '.join(matched_interests[:2])}")
    elif any(w in interests_text for w in goal_set):
        score += 4

    matched_swap_goals = [sk for sk in (swap_learn_skills or []) if _skill_matches(sk, required_skills)]
    if matched_swap_goals:
        score += 5
        reasons.append(f"wants to learn {', '.join(matched_swap_goals[:2])}")

    return min(15, score), reasons


async def recommend_team(
    creator_id: int,
    project_title: str,
    description: str,
    required_skills: List[str],
    schedule: str,
    team_size: int,
    learning_goal: str,
    candidates: List[Dict[str, Any]],
    exclude_user_ids: Optional[List[int]] = None,
    variation_seed: int = 0,
) -> Dict[str, Any]:
    """
    Recommend a complementary project team using a transparent weighted matching algorithm:
    - Complementary Skills Coverage: 45%
    - Schedule & Availability Fit:   25%
    - Proficiency Balance:           15%
    - Learning Goal Alignment:       15%
    Optionally refines explanations using the configured external AI API.
    """
    excluded = set(exclude_user_ids or [])
    clean_req = [s.strip() for s in required_skills if s and s.strip()]
    target_size = max(2, min(6, team_size))

    pool = [c for c in candidates if c["user_id"] not in excluded]
    creator_entry = next((c for c in pool if c["user_id"] == creator_id), None)

    selected: List[Dict[str, Any]] = []
    covered_so_far: set[str] = set()

    def build_member_payload(cand: Dict[str, Any], comp_skills: List[str], total_score: int, avail_note: str, goal_notes: List[str], is_creator: bool) -> Dict[str, Any]:
        c_skills = cand.get("technical_skills") or []
        matched = [req for req in clean_req if _skill_matches(req, c_skills)]
        role_title = _assign_role(matched, comp_skills, cand.get("preferred_job_role", ""), is_creator)
        parts: List[str] = []
        if comp_skills:
            parts.append(f"adds missing coverage in {', '.join(comp_skills)}")
        elif matched:
            parts.append(f"reinforces {', '.join(matched[:3])}")
        else:
            parts.append(f"brings {', '.join(c_skills[:3]) or 'core engineering'} versatility")
        parts.append(f"schedule {avail_note}")
        if goal_notes:
            parts.append(f"aligned with {'; '.join(goal_notes)}")
        explanation = f"Selected as {role_title}: " + "; ".join(parts) + "."
        return {
            "user_id": cand["user_id"],
            "full_name": cand["full_name"],
            "education": cand.get("education", ""),
            "experience_level": cand.get("experience_level", "Beginner"),
            "availability": cand.get("availability", "Weekends"),
            "career_readiness_score": cand.get("career_readiness_score", 50),
            "technical_skills": c_skills,
            "assigned_role": role_title,
            "matched_skills": matched,
            "complementary_skills": comp_skills,
            "compatibility_score": min(99, max(35, total_score)),
            "explanation": explanation,
            "is_creator": is_creator,
        }

    # Always include creator first if present in pool
    remaining = list(pool)
    if creator_entry:
        remaining = [c for c in remaining if c["user_id"] != creator_id]
        c_skills = creator_entry.get("technical_skills") or []
        matched = [req for req in clean_req if _skill_matches(req, c_skills)]
        for m in matched:
            covered_so_far.add(m)
        av_score, av_note = _availability_score(creator_entry.get("availability", "Weekends"), schedule)
        prof_score = _proficiency_score(creator_entry.get("career_readiness_score", 50), creator_entry.get("experience_level", "Beginner"))
        goal_score, goal_notes = _learning_goal_score(
            creator_entry.get("career_interests", []),
            creator_entry.get("preferred_job_role", ""),
            creator_entry.get("swap_learn_skills", []),
            learning_goal,
            clean_req,
        )
        skill_score = round((len(matched) / max(len(clean_req), 1)) * 45)
        selected.append(
            build_member_payload(
                creator_entry,
                matched,
                skill_score + av_score + prof_score + goal_score,
                av_note,
                goal_notes,
                True,
            )
        )

    # Greedy complementary selection with deterministic variation_seed for regeneration
    while len(selected) < target_size and remaining:
        scored_candidates: List[Tuple[int, Dict[str, Any], List[str], str, List[str]]] = []
        uncovered = [req for req in clean_req if req not in covered_so_far]

        for cand in remaining:
            c_skills = cand.get("technical_skills") or []
            matched_all = [req for req in clean_req if _skill_matches(req, c_skills)]
            comp_skills = [req for req in uncovered if _skill_matches(req, c_skills)]

            if uncovered:
                comp_ratio = len(comp_skills) / len(uncovered)
                base_ratio = len(matched_all) / max(len(clean_req), 1)
                skill_score = round(comp_ratio * 35 + base_ratio * 10)
            else:
                base_ratio = len(matched_all) / max(len(clean_req), 1)
                skill_score = round(base_ratio * 45)

            av_score, av_note = _availability_score(cand.get("availability", "Weekends"), schedule)
            prof_score = _proficiency_score(cand.get("career_readiness_score", 50), cand.get("experience_level", "Beginner"))
            goal_score, goal_notes = _learning_goal_score(
                cand.get("career_interests", []),
                cand.get("preferred_job_role", ""),
                cand.get("swap_learn_skills", []),
                learning_goal,
                clean_req,
            )
            total = skill_score + av_score + prof_score + goal_score
            scored_candidates.append((total, cand, comp_skills, av_note, goal_notes))

        scored_candidates.sort(key=lambda x: (x[0], len(x[2]), x[1]["career_readiness_score"]), reverse=True)

        # Apply subtle deterministic variation on regenerate across top-2 candidates when variation_seed > 0
        pick_idx = 0
        if variation_seed > 0 and len(scored_candidates) > 1:
            # Rotate top choices based on variation_seed and current slot index
            window = min(3, len(scored_candidates))
            candidate_idx = (variation_seed + len(selected)) % window
            # Keep quality high: only pick alternate if within 18 points of top score
            if scored_candidates[0][0] - scored_candidates[candidate_idx][0] <= 18:
                pick_idx = candidate_idx

        best_score, best_cand, best_comp, best_av_note, best_goal_notes = scored_candidates[pick_idx]
        for s in best_comp:
            covered_so_far.add(s)

        selected.append(
            build_member_payload(
                best_cand,
                best_comp,
                best_score,
                best_av_note,
                best_goal_notes,
                False,
            )
        )
        remaining = [c for c in remaining if c["user_id"] != best_cand["user_id"]]

    covered_skills, missing_skills, coverage_score = evaluate_team_coverage(
        clean_req, [m["technical_skills"] for m in selected]
    )

    matching_mode = "transparent_algorithm"
    ai_summary = (
        f"Transparent Matching Algorithm (45% Complementary Skills • 25% Schedule • 15% Proficiency • 15% Learning Goals): "
        f"Suggested {len(selected)}-member team covers {coverage_score}% of required skills for '{project_title}' on a {schedule} schedule."
    )
    if missing_skills:
        ai_summary += f" Missing skills ({', '.join(missing_skills)}) can be addressed via the Skill Swap Marketplace or a manual swap."

    if is_external_ai_configured():
        external = await _call_external_ai(
            "You are SkillBridge AI Team Coach. Summarize why this student project team works well and mention any missing skills concisely in 2-3 sentences.",
            json.dumps(
                {
                    "project": project_title,
                    "schedule": schedule,
                    "required_skills": clean_req,
                    "covered_skills": covered_skills,
                    "missing_skills": missing_skills,
                    "members": [{"name": m["full_name"], "role": m["assigned_role"], "matched": m["matched_skills"]} for m in selected],
                }
            ),
        )
        if external:
            matching_mode = "external_ai"
            ai_summary = external

    return {
        "project_title": project_title,
        "description": description,
        "schedule": schedule,
        "learning_goal": learning_goal,
        "required_skills": clean_req,
        "covered_skills": covered_skills,
        "missing_skills": missing_skills,
        "coverage_score": coverage_score,
        "matching_mode": matching_mode,
        "ai_summary": ai_summary,
        "members": selected,
    }

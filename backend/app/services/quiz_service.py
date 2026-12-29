import hashlib
import json
import re
from typing import Any, Dict, List, Optional, Tuple
import httpx

from ..config import settings
from .video_service import extract_youtube_id, fetch_youtube_captions

TIMESTAMP_RE = re.compile(r"\[(\d{1,2}:\d{2}(?::\d{2})?)\]")
PLAIN_TS_RE = re.compile(r"^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$")
VALID_CATEGORIES = ("concept", "application", "understanding")

FILLER_PREFIXES = (
    "welcome back",
    "hi everyone",
    "hello everyone",
    "in this video we will",
    "don't forget to subscribe",
    "like and subscribe",
)


def parse_timestamp_seconds(label: Optional[str]) -> Optional[int]:
    if not label:
        return None
    cleaned = label.strip().strip("[]")
    match = PLAIN_TS_RE.match(cleaned)
    if not match:
        return None
    hrs = int(match.group(1) or 0)
    mins = int(match.group(2))
    secs = int(match.group(3))
    if mins >= 60 or secs >= 60:
        return None
    return hrs * 3600 + mins * 60 + secs


def format_seconds_to_label(seconds: Optional[int]) -> Optional[str]:
    if seconds is None or seconds < 0:
        return None
    total = int(seconds)
    hrs = total // 3600
    mins = (total % 3600) // 60
    secs = total % 60
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


def compute_quiz_source_hash(
    video_url: str,
    transcript: str,
    reading: str,
    question_count: int,
) -> str:
    payload = "|".join(
        [
            (video_url or "").strip(),
            re.sub(r"\s+", " ", (transcript or "").strip()),
            re.sub(r"\s+", " ", (reading or "").strip()),
            str(int(question_count)),
        ]
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def parse_transcript_segments(content_text: str) -> List[Dict[str, Any]]:
    """
    Parse transcript/lesson text into clean timestamp-aware segments.
    Supports '[MM:SS] ...' markers as well as plain multi-sentence prose.
    """
    text = (content_text or "").strip()
    if not text:
        return []

    matches = list(TIMESTAMP_RE.finditer(text))
    segments: List[Dict[str, Any]] = []

    if matches:
        for idx, m in enumerate(matches):
            start_pos = m.end()
            end_pos = matches[idx + 1].start() if idx + 1 < len(matches) else len(text)
            chunk = re.sub(r"\s+", " ", text[start_pos:end_pos]).strip(" -:;\n\t")
            ts_label = m.group(1)
            ts_sec = parse_timestamp_seconds(ts_label)
            if len(chunk) >= 20:
                segments.append(
                    {
                        "timestamp_label": format_seconds_to_label(ts_sec) or ts_label,
                        "timestamp_seconds": ts_sec,
                        "text": chunk,
                    }
                )
    else:
        raw_sentences = re.split(r"(?<=[.!?])\s+|\n+", text)
        for sent in raw_sentences:
            cleaned = re.sub(r"\s+", " ", sent).strip()
            if len(cleaned) >= 25 and not cleaned.lower().startswith(FILLER_PREFIXES):
                segments.append(
                    {
                        "timestamp_label": None,
                        "timestamp_seconds": None,
                        "text": cleaned,
                    }
                )

    return segments


def validate_quiz_questions(
    questions: List[Dict[str, Any]],
    min_questions: int = 5,
    max_questions: int = 10,
) -> Tuple[bool, List[Dict[str, Any]], str]:
    """
    Validate and normalize quiz questions before saving.
    Enforces 4 distinct non-empty options, single valid correct_option (0..3),
    non-empty explanation, and deduplication of question text.
    """
    if not isinstance(questions, list):
        return False, [], "Questions payload must be a list."

    seen_stems: set[str] = set()
    cleaned: List[Dict[str, Any]] = []

    for idx, q in enumerate(questions):
        if not isinstance(q, dict):
            continue
        stem = re.sub(r"\s+", " ", str(q.get("question") or q.get("question_text") or "")).strip()
        if len(stem) < 10:
            continue
        norm_stem = re.sub(r"[^a-z0-9 ]", "", stem.lower()).strip()
        if norm_stem in seen_stems:
            continue

        raw_opts = q.get("options") or []
        if not isinstance(raw_opts, list) or len(raw_opts) != 4:
            continue
        opts = [re.sub(r"\s+", " ", str(o or "")).strip() for o in raw_opts]
        if any(not o for o in opts) or len({o.lower() for o in opts}) < 4:
            continue

        raw_correct = q.get("correct_option", q.get("correct"))
        try:
            correct_idx = int(raw_correct)
        except (TypeError, ValueError):
            continue
        if correct_idx < 0 or correct_idx > 3:
            continue

        explanation = re.sub(r"\s+", " ", str(q.get("explanation") or "")).strip()
        if len(explanation) < 8:
            continue

        ts_sec = q.get("timestamp_seconds")
        ts_label = q.get("timestamp_label")
        if ts_sec is not None:
            try:
                ts_sec = max(0, int(ts_sec))
                ts_label = ts_label or format_seconds_to_label(ts_sec)
            except (TypeError, ValueError):
                ts_sec = None
        elif ts_label:
            parsed_sec = parse_timestamp_seconds(str(ts_label))
            ts_sec = parsed_sec
            ts_label = format_seconds_to_label(parsed_sec) if parsed_sec is not None else None

        cat = str(q.get("category") or "concept").strip().lower()
        if cat not in VALID_CATEGORIES:
            cat = "concept"

        seen_stems.add(norm_stem)
        cleaned.append(
            {
                "id": str(q.get("id") or f"q{len(cleaned) + 1}"),
                "question": stem,
                "options": opts,
                "correct_option": correct_idx,
                "explanation": explanation,
                "timestamp_label": ts_label,
                "timestamp_seconds": ts_sec,
                "category": cat,
            }
        )
        if len(cleaned) >= max_questions:
            break

    if len(cleaned) < min_questions:
        return (
            False,
            cleaned,
            f"Quiz must contain at least {min_questions} valid unique questions with 4 distinct options and explanations (found {len(cleaned)}).",
        )

    return True, cleaned, ""


async def resolve_authorized_content(
    video_url: str,
    transcript: Optional[str],
    reading: Optional[str],
    fetch_captions: bool = True,
) -> Dict[str, Any]:
    """
    Resolve authorized lesson content without ever inventing video content.
    Priority:
      1. Uploaded/saved module transcript
      2. Server-fetched YouTube captions (when video_url is YouTube & accessible)
      3. Module reading / study material (if substantial)
      4. None -> clearly reports 'needs_transcript'
    """
    clean_transcript = (transcript or "").strip()
    if len(clean_transcript) >= 50:
        return {
            "has_content": True,
            "content_text": clean_transcript,
            "content_source": "uploaded_transcript",
            "transcript": clean_transcript,
        }

    if fetch_captions and extract_youtube_id(video_url or ""):
        captions = await fetch_youtube_captions(video_url)
        if captions and len(captions.strip()) >= 50:
            return {
                "has_content": True,
                "content_text": captions,
                "content_source": "youtube_captions",
                "transcript": captions,
            }

    clean_reading = (reading or "").strip()
    if len(clean_reading) >= 60:
        return {
            "has_content": True,
            "content_text": clean_reading,
            "content_source": "lesson_material",
            "transcript": clean_transcript,
        }

    return {
        "has_content": False,
        "content_text": "",
        "content_source": "none",
        "transcript": clean_transcript,
    }


async def _call_external_ai_quiz(
    course_title: str,
    module_title: str,
    content_text: str,
    content_source: str,
    question_count: int,
) -> Optional[List[Dict[str, Any]]]:
    """Generate structured MCQ JSON using configured OpenAI-compatible AI endpoint."""
    if not settings.AI_API_KEY:
        return None

    system_prompt = (
        "You are an educational assessment designer for SkillBridge AI. "
        "Generate strict JSON ONLY (no markdown fences) containing a JSON array of multiple-choice questions "
        "grounded EXCLUSIVELY in the provided transcript or lesson content. "
        "Never invent facts or claims not present in the provided text."
    )
    user_prompt = json.dumps(
        {
            "course_title": course_title,
            "module_title": module_title,
            "content_source": content_source,
            "question_count": question_count,
            "requirements": {
                "options_per_question": 4,
                "categories": ["concept", "application", "understanding"],
                "include_timestamps_from_text_when_present": True,
                "schema": [
                    {
                        "question": "Clear question stem",
                        "options": ["Option A", "Option B", "Option C", "Option D"],
                        "correct_option": 0,
                        "explanation": "Concise explanation grounded in the lesson text",
                        "timestamp_label": "01:25 or null",
                        "timestamp_seconds": 85,
                        "category": "concept | application | understanding",
                    }
                ],
            },
            "authorized_content": content_text[:11000],
        }
    )

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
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
                    "temperature": 0.3,
                    "max_tokens": 2200,
                },
            )
            if resp.status_code != 200:
                return None
            raw = resp.json()["choices"][0]["message"]["content"].strip()
            raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw, flags=re.IGNORECASE | re.DOTALL).strip()
            parsed = json.loads(raw)
            if isinstance(parsed, dict) and isinstance(parsed.get("questions"), list):
                parsed = parsed["questions"]
            if isinstance(parsed, list):
                return parsed
    except Exception:
        return None
    return None


def _condense_clause(text: str, max_len: int = 110) -> str:
    cleaned = re.sub(r"\s+", " ", text).strip().rstrip(".")
    if len(cleaned) <= max_len:
        return cleaned
    cut = cleaned[:max_len].rsplit(" ", 1)[0]
    return cut.rstrip(",;:") + "..."


def _extract_subject_predicate(sentence: str) -> Optional[Tuple[str, str, str]]:
    """Extract (subject, verb_relation, predicate) from clear educational statements."""
    patterns = [
        r"^([A-Za-z0-9_+.#/\-` ]{2,45}?)\s+(is|are|refers to|means|enables|allows|prevents|stores|handles|validates|computes|defines|provides|creates|runs|uses)\s+(.{18,160})$",
    ]
    clean = re.sub(r"\s+", " ", sentence).strip().rstrip(".")
    for pat in patterns:
        m = re.match(pat, clean)
        if m:
            subj = m.group(1).strip()
            rel = m.group(2).strip()
            pred = m.group(3).strip()
            if len(subj.split()) <= 6 and not subj.lower().startswith(("it ", "this ", "that ", "they ", "we ", "you ")):
                return subj, rel, pred
    return None


def _build_contrast_distractors(
    correct_text: str,
    pool_statements: List[str],
    subject: str = "",
) -> List[str]:
    """Build 3 plausible, mutually distinct distractors from lesson facts + domain inversions."""
    distractors: List[str] = []
    corr_norm = correct_text.lower().strip()

    for stmt in pool_statements:
        cand = _condense_clause(stmt, 105)
        if cand.lower() != corr_norm and cand.lower() not in {d.lower() for d in distractors}:
            if len(cand) >= 15:
                distractors.append(cand)
        if len(distractors) >= 2:
            break

    subj_prefix = f"{subject} " if subject else "This mechanism "
    fallbacks = [
        f"It bypasses validation and stores raw state globally without structure",
        f"{subj_prefix}replaces all testing and executes steps in random order",
        f"It is used strictly to disable modularity and ignore runtime boundaries",
        f"It hardcodes configuration values directly inside client templates",
    ]
    for fb in fallbacks:
        c = _condense_clause(fb, 105)
        if c.lower() != corr_norm and c.lower() not in {d.lower() for d in distractors}:
            distractors.append(c)
        if len(distractors) == 3:
            break

    return distractors[:3]


def _synthesize_questions_from_text(
    course_title: str,
    module_title: str,
    content_text: str,
    question_count: int = 5,
) -> List[Dict[str, Any]]:
    """
    Deterministic, content-grounded question generator when external AI is not configured.
    Parses actual timestamped transcript/lesson statements into Concept, Application,
    and Understanding MCQs without inventing outside facts.
    """
    segments = parse_transcript_segments(content_text)
    if not segments:
        return []

    # Break segments into individual factual sentences keeping each segment's timestamp
    fact_units: List[Dict[str, Any]] = []
    for seg in segments:
        for sent in re.split(r"(?<=[.!?])\s+", seg["text"]):
            s = re.sub(r"\s+", " ", sent).strip()
            if len(s) >= 25 and not s.lower().startswith(FILLER_PREFIXES):
                fact_units.append(
                    {
                        "sentence": s,
                        "timestamp_label": seg["timestamp_label"],
                        "timestamp_seconds": seg["timestamp_seconds"],
                    }
                )

    if not fact_units:
        fact_units = [
            {
                "sentence": seg["text"],
                "timestamp_label": seg["timestamp_label"],
                "timestamp_seconds": seg["timestamp_seconds"],
            }
            for seg in segments
        ]

    all_predicates: List[str] = []
    parsed_facts: List[Tuple[Dict[str, Any], Optional[Tuple[str, str, str]]]] = []
    for fu in fact_units:
        sp = _extract_subject_predicate(fu["sentence"])
        parsed_facts.append((fu, sp))
        if sp:
            all_predicates.append(f"{sp[1]} {sp[2]}")
        else:
            all_predicates.append(fu["sentence"])

    generated: List[Dict[str, Any]] = []
    target = max(5, min(10, int(question_count)))

    for idx, (fu, sp) in enumerate(parsed_facts):
        if len(generated) >= target:
            break
        ts_label = fu["timestamp_label"]
        ts_sec = fu["timestamp_seconds"]
        ts_note = f" (discussed at {ts_label})" if ts_label else ""
        other_pool = [p for j, p in enumerate(all_predicates) if j != idx]

        role_cycle = VALID_CATEGORIES[idx % len(VALID_CATEGORIES)]

        if sp:
            subj, rel, pred = sp
            correct_ans = _condense_clause(f"It {rel} {pred}" if rel not in ("is", "are") else pred.capitalize(), 108)
            distractors = _build_contrast_distractors(correct_ans, other_pool, subject=subj)
            if role_cycle == "concept":
                q_text = f"In '{module_title}', what accurately describes {subj}{ts_note}?"
            elif role_cycle == "application":
                q_text = f"When applying {subj} in practice{ts_note}, what does the lesson explain?"
            else:
                q_text = f"Why is {subj} highlighted in this lesson segment{ts_note}?"
            explanation = f"According to the lesson{ts_note}: {fu['sentence']}"
        else:
            correct_ans = _condense_clause(fu["sentence"], 108)
            distractors = _build_contrast_distractors(correct_ans, other_pool)
            if role_cycle == "concept":
                q_text = f"Which key concept is established in '{module_title}'{ts_note}?"
            elif role_cycle == "application":
                q_text = f"Which practical takeaway matches the walkthrough in '{module_title}'{ts_note}?"
            else:
                q_text = f"Which statement accurately reflects the explanation in '{module_title}'{ts_note}?"
            explanation = f"Verified from lesson content{ts_note}: {fu['sentence']}"

        if len(distractors) < 3:
            continue

        # Deterministic placement of correct option across 0..3 so answer keys vary naturally
        correct_idx = (idx * 3 + len(subj if sp else module_title)) % 4
        options = list(distractors)
        options.insert(correct_idx, correct_ans)

        generated.append(
            {
                "id": f"q{len(generated) + 1}",
                "question": q_text,
                "options": options,
                "correct_option": correct_idx,
                "explanation": explanation,
                "timestamp_label": ts_label,
                "timestamp_seconds": ts_sec,
                "category": role_cycle,
            }
        )

    # If fewer than 5 parsed facts existed (short transcript), synthesize comprehension variations from available segments
    seg_idx = 0
    while len(generated) < target and segments:
        seg = segments[seg_idx % len(segments)]
        seg_idx += 1
        if seg_idx > len(segments) * 3:
            break
        ts_label = seg["timestamp_label"]
        ts_sec = seg["timestamp_seconds"]
        ts_note = f" at {ts_label}" if ts_label else ""
        words = [w.strip(".,:;()[]\"'") for w in seg["text"].split() if len(w.strip(".,:;()[]\"'")) >= 5]
        anchor = words[min(len(words) - 1, seg_idx)] if words else course_title
        correct_ans = _condense_clause(seg["text"], 108)
        other_pool = [s["text"] for s in segments if s is not seg]
        distractors = _build_contrast_distractors(correct_ans, other_pool)
        if len(distractors) < 3:
            continue
        correct_idx = (len(generated) + 1) % 4
        options = list(distractors)
        options.insert(correct_idx, correct_ans)
        cat = VALID_CATEGORIES[len(generated) % 3]
        generated.append(
            {
                "id": f"q{len(generated) + 1}",
                "question": f"Regarding '{anchor}' in {module_title}{ts_note}, which summary matches the lesson?",
                "options": options,
                "correct_option": correct_idx,
                "explanation": f"Directly covered in the module lesson{ts_note}: {seg['text']}",
                "timestamp_label": ts_label,
                "timestamp_seconds": ts_sec,
                "category": cat,
            }
        )

    return generated[:target]


async def generate_quiz_from_content(
    course_title: str,
    module_title: str,
    video_url: str,
    transcript: Optional[str],
    reading: Optional[str],
    question_count: int = 5,
    fetch_captions: bool = True,
) -> Dict[str, Any]:
    """
    End-to-end server-side quiz generator:
    1. Resolves authorized transcript, live captions, or lesson reading.
    2. Never invents video content when unavailable.
    3. Calls External AI when AI_API_KEY is configured, else deterministic content analyzer.
    4. Validates all generated questions before returning.
    """
    target_count = max(5, min(10, int(question_count or 5)))
    resolved = await resolve_authorized_content(
        video_url=video_url,
        transcript=transcript,
        reading=reading,
        fetch_captions=fetch_captions,
    )

    if not resolved["has_content"]:
        return {
            "ok": False,
            "status": "needs_transcript",
            "content_source": "none",
            "generation_mode": "unavailable",
            "transcript": resolved["transcript"],
            "source_hash": "",
            "questions": [],
            "message": (
                "No video captions, uploaded transcript, or sufficient lesson material could be accessed for this video. "
                "Please upload a module transcript or create quiz questions manually."
            ),
        }

    content_text = resolved["content_text"]
    content_source = resolved["content_source"]
    src_hash = compute_quiz_source_hash(video_url, resolved["transcript"], reading or "", target_count)

    ai_questions = await _call_external_ai_quiz(
        course_title=course_title,
        module_title=module_title,
        content_text=content_text,
        content_source=content_source,
        question_count=target_count,
    )
    if ai_questions:
        ok, cleaned, _err = validate_quiz_questions(ai_questions, min_questions=5, max_questions=target_count)
        if ok:
            return {
                "ok": True,
                "status": "approved",
                "content_source": content_source,
                "generation_mode": "external_ai",
                "transcript": resolved["transcript"],
                "source_hash": src_hash,
                "questions": cleaned,
                "message": f"Generated {len(cleaned)} validated questions via external AI from {content_source}.",
            }

    local_questions = _synthesize_questions_from_text(
        course_title=course_title,
        module_title=module_title,
        content_text=content_text,
        question_count=target_count,
    )
    ok, cleaned, err = validate_quiz_questions(local_questions, min_questions=5, max_questions=target_count)
    if not ok:
        return {
            "ok": False,
            "status": "needs_transcript",
            "content_source": content_source,
            "generation_mode": "unavailable",
            "transcript": resolved["transcript"],
            "source_hash": "",
            "questions": [],
            "message": (
                f"Authorized content was too brief to generate {target_count} distinct questions ({err}). "
                "Please add a richer transcript or create questions manually."
            ),
        }

    return {
        "ok": True,
        "status": "approved",
        "content_source": content_source,
        "generation_mode": "content_analyzer",
        "transcript": resolved["transcript"],
        "source_hash": src_hash,
        "questions": cleaned,
        "message": f"Generated {len(cleaned)} validated questions from {content_source}.",
    }


def sanitize_quiz_for_student(quiz_questions: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Strip answer keys and explanations before sending quiz questions to a student."""
    sanitized = []
    for idx, q in enumerate(quiz_questions or []):
        sanitized.append(
            {
                "id": str(q.get("id") or f"q{idx + 1}"),
                "question": q.get("question") or "",
                "options": list(q.get("options") or []),
                "timestamp_label": q.get("timestamp_label"),
                "timestamp_seconds": q.get("timestamp_seconds"),
                "category": q.get("category") or "concept",
            }
        )
    return sanitized


def sanitize_course_modules_for_student(modules: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Remove any embedded legacy quiz answer keys from course.modules returned to students."""
    clean_modules = []
    for m in modules or []:
        mod_copy = dict(m)
        mod_copy.pop("quiz", None)
        clean_modules.append(mod_copy)
    return clean_modules

import re
from typing import Tuple
from urllib.parse import parse_qs, urlparse

YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
DIRECT_VIDEO_EXTS = (".mp4", ".webm", ".ogg", ".m4v")


def extract_youtube_id(url: str) -> str | None:
    try:
        parsed = urlparse(url.strip())
    except Exception:
        return None
    host = (parsed.hostname or "").lower()
    path = parsed.path or ""

    if host in ("youtu.be", "www.youtu.be"):
        vid = path.strip("/").split("/")[0]
        return vid if YOUTUBE_ID_RE.match(vid) else None

    if host in ("youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"):
        if path == "/watch":
            vid = parse_qs(parsed.query).get("v", [""])[0]
            return vid if YOUTUBE_ID_RE.match(vid) else None
        for prefix in ("/embed/", "/shorts/", "/live/"):
            if path.startswith(prefix):
                vid = path[len(prefix):].split("/")[0]
                return vid if YOUTUBE_ID_RE.match(vid) else None
    return None


def validate_video_url(url: str | None) -> Tuple[bool, str, str]:
    """
    Validate a course/module video URL.
    Returns (is_valid, video_type, normalized_url_or_error_message).
    Empty string is valid (represents intentionally cleared/unavailable video).
    """
    cleaned = (url or "").strip()
    if not cleaned:
        return True, "none", ""

    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return False, "invalid", "Video URL must start with http:// or https:// and include a valid host."

    yt_id = extract_youtube_id(cleaned)
    if yt_id:
        return True, "youtube", f"https://www.youtube.com/watch?v={yt_id}"

    lower_path = (parsed.path or "").lower()
    if any(lower_path.endswith(ext) for ext in DIRECT_VIDEO_EXTS):
        return True, "mp4", cleaned

    return (
        False,
        "invalid",
        "Unsupported video URL. Provide a valid YouTube link (youtube.com/watch?v=... or youtu.be/...) or a direct .mp4/.webm/.ogg video URL.",
    )

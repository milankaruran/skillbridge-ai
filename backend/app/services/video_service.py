import html
import json
import re
import xml.etree.ElementTree as ET
from typing import Optional, Tuple
from urllib.parse import parse_qs, urlparse
import httpx

YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
DIRECT_VIDEO_EXTS = (".mp4", ".webm", ".ogg", ".m4v")


def _fmt_mmss(seconds: float) -> str:
    total = max(0, int(seconds))
    hrs = total // 3600
    mins = (total % 3600) // 60
    secs = total % 60
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


async def fetch_youtube_captions(video_url: str, max_chars: int = 12000) -> Optional[str]:
    """
    Attempt to retrieve publicly available YouTube captions/subtitles on the server.
    Returns timestamped '[MM:SS] caption text' lines if accessible and non-empty,
    or None cleanly if captions are disabled, empty, or unavailable.
    Never invents or fabricates captions.
    """
    yt_id = extract_youtube_id(video_url or "")
    if not yt_id:
        return None
    try:
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=True) as client:
            page_resp = await client.get(
                f"https://www.youtube.com/watch?v={yt_id}",
                headers={"Accept-Language": "en-US,en;q=0.9"},
            )
            if page_resp.status_code != 200:
                return None
            match = re.search(r'"captionTracks":(\[.*?\])', page_resp.text)
            if not match:
                return None
            tracks = json.loads(match.group(1))
            if not isinstance(tracks, list) or not tracks:
                return None

            # Prefer English track (non-ASR first, then any English, then first track)
            chosen = next(
                (t for t in tracks if t.get("languageCode", "").startswith("en") and t.get("kind") != "asr"),
                None,
            ) or next(
                (t for t in tracks if t.get("languageCode", "").startswith("en")),
                tracks[0],
            )
            base_url = chosen.get("baseUrl")
            if not base_url:
                return None

            cap_resp = await client.get(base_url)
            if cap_resp.status_code != 200 or not cap_resp.text.strip():
                return None

            root = ET.fromstring(cap_resp.text)
            lines: list[str] = []
            bucket_start: Optional[float] = None
            bucket_words: list[str] = []

            for elem in root.iter("text"):
                raw_txt = html.unescape("".join(elem.itertext())).replace("\n", " ").strip()
                if not raw_txt:
                    continue
                start_sec = float(elem.attrib.get("start", "0") or 0)
                if bucket_start is None:
                    bucket_start = start_sec
                bucket_words.append(raw_txt)
                # Group into ~20-second readable transcript segments
                if start_sec - bucket_start >= 20 or len(" ".join(bucket_words)) >= 220:
                    lines.append(f"[{_fmt_mmss(bucket_start)}] {' '.join(bucket_words)}")
                    bucket_start = None
                    bucket_words = []

            if bucket_words and bucket_start is not None:
                lines.append(f"[{_fmt_mmss(bucket_start)}] {' '.join(bucket_words)}")

            joined = "\n".join(lines).strip()
            if len(joined) < 40:
                return None
            return joined[:max_chars]
    except Exception:
        return None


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

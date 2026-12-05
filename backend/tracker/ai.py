"""
AI link reader: fetches a scholarship web page and asks Google Gemini to pull
out the key details (name, deadline, country...) and the documents required.

Needs a Gemini API key in backend/.env:
    GEMINI_API_KEY=your-key-here
    GEMINI_MODEL=gemini-3.8-flash      (optional)
"""

import json
import os
import re
import urllib.error
import urllib.request
from html.parser import HTMLParser

GEMINI_URL = os.environ.get(
    "GEMINI_URL", "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
)
DEFAULT_MODEL = "gemini-3.8-flash"
MAX_PAGE_CHARS = 20000

DOC_TYPES = ["cv", "transcript", "degree", "lor", "sop", "test", "passport", "other"]


class AIError(Exception):
    """An error with a message that is safe to show to the user."""

    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status


# ---------- 1. Read the web page ----------

class _TextExtractor(HTMLParser):
    """Keeps visible text, skips scripts, styles, menus and footers."""

    SKIP = {"script", "style", "noscript", "svg", "nav", "footer", "header", "form"}

    def __init__(self):
        super().__init__()
        self.parts = []
        self._skip_depth = 0

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self._skip_depth += 1

    def handle_endtag(self, tag):
        if tag in self.SKIP and self._skip_depth:
            self._skip_depth -= 1

    def handle_data(self, data):
        if not self._skip_depth and data.strip():
            self.parts.append(data.strip())


def fetch_page_text(url):
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ScholarTrack/1.0",
            "Accept": "text/html,application/xhtml+xml",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            content_type = response.headers.get("Content-Type", "")
            if "html" not in content_type and "text" not in content_type:
                raise AIError(
                    "That link isn't a normal web page (it might be a PDF). "
                    "Copy the text from it and use 'Paste the page text' instead.",
                    status=422,
                )
            raw = response.read(2_000_000).decode("utf-8", errors="ignore")
    except AIError:
        raise
    except (urllib.error.URLError, TimeoutError, ValueError):
        raise AIError(
            "Couldn't open that website (it may block automatic readers). "
            "Copy the text from the page and use 'Paste the page text' instead.",
            status=422,
        )

    parser = _TextExtractor()
    parser.feed(raw)
    text = re.sub(r"\s+", " ", " ".join(parser.parts))
    if len(text) < 200:
        raise AIError(
            "That page had almost no readable text (it probably loads with JavaScript). "
            "Copy the text from the page and use 'Paste the page text' instead.",
            status=422,
        )
    return text[:MAX_PAGE_CHARS]


# ---------- 2. Ask Gemini ----------

PROMPT = """You read scholarship and university program web pages for a student.
Today's date is {today}. Extract the details below from the page text.

Rules:
- Only use information that is in the text. If something isn't there, use null (or [] for lists).
- "deadline": the application deadline for the NEXT upcoming round, formatted YYYY-MM-DD.
  If only a month is given, use null. Never guess a date.
- "required_documents": the documents an applicant must submit. For each, give a short
  "label" (e.g. "Two academic references") and a "doc_type", one of: {doc_types}.
- Keep "summary", "eligibility" and "funding" to one or two plain sentences each.

Return JSON only, with exactly these keys:
{{"name": str|null, "provider": str|null, "country": str|null, "deadline": str|null,
  "summary": str|null, "eligibility": str|null, "funding": str|null,
  "required_documents": [{{"label": str, "doc_type": str}}]}}

Page URL: {url}
Page text:
\"\"\"{text}\"\"\"
"""


def ask_gemini(page_text, url, today):
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise AIError(
            "The AI reader isn't set up yet: add GEMINI_API_KEY to backend/.env "
            "and restart the Django server (see README).",
            status=503,
        )
    model = os.environ.get("GEMINI_MODEL", "").strip() or DEFAULT_MODEL

    body = {
        "contents": [{
            "role": "user",
            "parts": [{"text": PROMPT.format(
                today=today, doc_types=", ".join(DOC_TYPES), url=url or "(pasted text)", text=page_text,
            )}],
        }],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.1},
    }
    request = urllib.request.Request(
        GEMINI_URL.format(model=model),
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", errors="ignore")[:300]
        if err.code in (401, 403):
            raise AIError("Gemini rejected the API key. Check GEMINI_API_KEY in backend/.env.")
        if err.code == 404:
            raise AIError(f"Gemini model '{model}' wasn't found. Change GEMINI_MODEL in backend/.env.")
        if err.code == 429:
            raise AIError("Gemini's free limit was reached. Wait a minute and try again.")
        raise AIError(f"Gemini returned an error ({err.code}): {detail}")
    except (urllib.error.URLError, TimeoutError):
        raise AIError("Couldn't reach Gemini. Check your internet connection.")

    try:
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(text)
    except (KeyError, IndexError, json.JSONDecodeError):
        raise AIError("Gemini's answer couldn't be read. Try again.")


# ---------- 3. Clean the answer ----------

def _clean_str(value, limit):
    if not isinstance(value, str):
        return ""
    return value.strip()[:limit]


def clean_result(raw, url, today):
    deadline = raw.get("deadline")
    if not (isinstance(deadline, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", deadline)):
        deadline = None

    docs = []
    for item in raw.get("required_documents") or []:
        if not isinstance(item, dict):
            continue
        label = _clean_str(item.get("label"), 200)
        if not label:
            continue
        doc_type = item.get("doc_type") if item.get("doc_type") in DOC_TYPES else "other"
        docs.append({"label": label, "doc_type": doc_type})

    return {
        "name": _clean_str(raw.get("name"), 200),
        "provider": _clean_str(raw.get("provider"), 200),
        "country": _clean_str(raw.get("country"), 100),
        "link": url or "",
        "deadline": deadline,
        "deadline_passed": bool(deadline and deadline < today),
        "summary": _clean_str(raw.get("summary"), 600),
        "eligibility": _clean_str(raw.get("eligibility"), 600),
        "funding": _clean_str(raw.get("funding"), 600),
        "required_documents": docs[:15],
    }


def read_scholarship(url, pasted_text, today):
    """Main entry point used by the view."""
    if pasted_text and pasted_text.strip():
        page_text = re.sub(r"\s+", " ", pasted_text)[:MAX_PAGE_CHARS]
    else:
        page_text = fetch_page_text(url)
    raw = ask_gemini(page_text, url, today)
    if not isinstance(raw, dict):
        raise AIError("Gemini's answer couldn't be read. Try again.")
    return clean_result(raw, url, today)

"""Validation and normalization for per-record AI issue and sentiment classification."""

from typing import Any

VALID_SENTIMENTS = {"positive": "Positive", "neutral": "Neutral", "negative": "Negative"}
VALID_SEVERITIES = {"high": "High", "critical": "High", "medium": "Medium", "low": "Low"}


def normalize_analyzed_item(raw: dict[str, Any], valid_record_ids: set[int]) -> dict[str, Any] | None:
    """Validate and normalize a single record classification returned by Groq."""
    try:
        record_id = int(raw.get("record_id"))
    except (TypeError, ValueError):
        return None

    if record_id not in valid_record_ids:
        return None

    raw_sent = str(raw.get("sentiment", "Neutral")).strip().lower()
    sentiment = VALID_SENTIMENTS.get(raw_sent, "Neutral")

    raw_sev = str(raw.get("severity", "Low" if sentiment == "Positive" else "Medium")).strip().lower()
    severity = VALID_SEVERITIES.get(raw_sev, "Medium")

    topic = str(raw.get("main_topic") or "General Feedback").strip()[:100]
    issue = str(raw.get("customer_issue") or "None").strip()[:120]
    if sentiment == "Positive" and issue.lower() in {"", "none", "n/a", "no issue"}:
        issue = "None"
    elif not issue:
        issue = "General Concern"

    emotion = str(raw.get("emotion") or ("Satisfied" if sentiment == "Positive" else "Concerned")).strip()[:60]
    summary = str(raw.get("summary") or "").strip()[:300]

    return {
        "record_id": record_id,
        "sentiment": sentiment,
        "main_topic": topic,
        "customer_issue": issue,
        "severity": severity,
        "emotion": emotion,
        "summary": summary or f"{sentiment} feedback regarding {topic}.",
    }

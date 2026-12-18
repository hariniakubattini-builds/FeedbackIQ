"""Time-series trend computation separating deterministic math from AI summaries."""

from collections import defaultdict
from typing import Any, Optional

from backend.database.operations import list_feedback_records
from backend.integrations.groq_client import GroqServiceError, groq_client


def compute_trends(
    user_id: int,
    range_key: Optional[str] = None,
    trend_filter: str = "all",
) -> dict[str, Any]:
    records = list_feedback_records(user_id=user_id, range_key=range_key)
    if not records:
        return {
            "volume_series": [],
            "calculated_trends": {
                "increasing": [],
                "decreasing": [],
                "emerging": [],
                "recurring": [],
            },
            "ai_status": "No data",
            "ai_summary": "",
        }

    # Sort chronologically by date
    sorted_records = sorted(records, key=lambda r: str(r.get("date") or ""))

    by_date: dict[str, dict[str, int]] = defaultdict(
        lambda: {"total": 0, "positive": 0, "negative": 0, "neutral": 0}
    )
    for r in sorted_records:
        dt = str(r.get("date") or "Unknown")[:10]
        by_date[dt]["total"] += 1
        sent = str(r.get("sentiment") or "").lower()
        if sent in {"positive", "negative", "neutral"}:
            by_date[dt][sent] += 1

    volume_series = [{"period": dt, **vals} for dt, vals in sorted(by_date.items())]

    # Split records chronologically into early half vs recent half
    midpoint = max(1, len(sorted_records) // 2)
    early = sorted_records[:midpoint]
    recent = sorted_records[midpoint:]

    early_issues: dict[str, int] = defaultdict(int)
    recent_issues: dict[str, int] = defaultdict(int)
    issue_dates: dict[str, set[str]] = defaultdict(set)

    for r in early:
        iss = r.get("customer_issue")
        if iss and str(iss).lower() not in {"none", "no issue", ""}:
            early_issues[iss] += 1
            issue_dates[iss].add(str(r.get("date") or "")[:7])

    for r in recent:
        iss = r.get("customer_issue")
        if iss and str(iss).lower() not in {"none", "no issue", ""}:
            recent_issues[iss] += 1
            issue_dates[iss].add(str(r.get("date") or "")[:7])

    increasing, decreasing, emerging, recurring = [], [], [], []
    all_names = sorted(set(early_issues.keys()) | set(recent_issues.keys()))

    for name in all_names:
        ec = early_issues[name]
        rc = recent_issues[name]
        total_cnt = ec + rc
        periods_present = len(issue_dates[name])

        if ec == 0 and rc > 0:
            emerging.append({"issue_name": name, "early_count": ec, "recent_count": rc})
        elif rc > ec:
            increasing.append({"issue_name": name, "early_count": ec, "recent_count": rc})
        elif rc < ec:
            decreasing.append({"issue_name": name, "early_count": ec, "recent_count": rc})

        if total_cnt >= 2 and periods_present >= 2:
            recurring.append(
                {
                    "issue_name": name,
                    "periods_present": periods_present,
                    "total_count": total_cnt,
                }
            )

    if trend_filter == "increasing":
        decreasing, emerging, recurring = [], [], []
    elif trend_filter == "decreasing":
        increasing, emerging, recurring = [], [], []
    elif trend_filter == "emerging":
        increasing, decreasing, recurring = [], [], []
    elif trend_filter == "recurring":
        increasing, decreasing, emerging = [], [], []

    ai_status = "Calculated SQLite timestamps"
    ai_summary = (
        f"Observed {len(increasing)} rising issue(s), {len(emerging)} newly emerging issue(s), "
        f"and {len(decreasing)} decreasing issue(s) across {len(volume_series)} timestamped dates."
        if any([increasing, emerging, decreasing, recurring])
        else "Run AI analysis on your feedback records to classify issues before computing issue-level trends."
    )

    if groq_client.is_configured() and any([increasing, emerging, decreasing, recurring]):
        try:
            ai_summary = groq_client.chat_text(
                system_prompt="You are FeedbackIQ's trend analyst. Summarize the calculated issue trends in 2 concise sentences without inventing new numbers.",
                user_prompt=f"Increasing: {increasing}\nDecreasing: {decreasing}\nEmerging: {emerging}\nRecurring: {recurring}",
                temperature=0.2,
            )
            ai_status = f"Groq AI ({groq_client.model})"
        except GroqServiceError:
            ai_status = "Calculated SQLite timestamps (Groq unavailable)"

    return {
        "volume_series": volume_series,
        "calculated_trends": {
            "increasing": increasing,
            "decreasing": decreasing,
            "emerging": emerging,
            "recurring": recurring,
        },
        "ai_status": ai_status,
        "ai_summary": ai_summary,
    }

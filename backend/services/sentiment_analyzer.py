"""Deterministic sentiment aggregation from analyzed SQLite records."""

from collections import defaultdict
from typing import Any, Optional

from backend.database.operations import list_feedback_records


def compute_sentiment_summary(
    user_id: int,
    range_key: Optional[str] = None,
    source: Optional[str] = None,
    search: Optional[str] = None,
) -> dict[str, Any]:
    records = list_feedback_records(
        user_id=user_id,
        range_key=range_key,
        source=source,
        search=search,
    )

    analyzed = [r for r in records if r.get("sentiment")]
    counts = {"positive": 0, "neutral": 0, "negative": 0}
    by_period: dict[str, dict[str, int]] = defaultdict(
        lambda: {"positive": 0, "neutral": 0, "negative": 0}
    )
    by_source: dict[str, dict[str, int]] = defaultdict(
        lambda: {"positive": 0, "neutral": 0, "negative": 0}
    )

    for r in analyzed:
        s = str(r["sentiment"]).strip().lower()
        if s not in counts:
            s = "neutral"
        counts[s] += 1
        period = str(r.get("date") or "Unknown")[:10]
        by_period[period][s] += 1
        src = r.get("source") or "General"
        by_source[src][s] += 1

    total = len(analyzed)
    pos_pct = round((counts["positive"] / total) * 100, 1) if total else 0.0
    neu_pct = round((counts["neutral"] / total) * 100, 1) if total else 0.0
    neg_pct = round((counts["negative"] / total) * 100, 1) if total else 0.0

    over_time = [
        {"period": period, **vals}
        for period, vals in sorted(by_period.items(), key=lambda x: x[0])
    ]
    sources = [
        {"source": src, **vals, "total": sum(vals.values())}
        for src, vals in sorted(by_source.items(), key=lambda x: -sum(x[1].values()))
    ]

    examples = [
        {
            "id": r["id"],
            "feedback_id": r["feedback_id"],
            "feedback_text": r["feedback_text"],
            "sentiment": r["sentiment"],
            "topic": r.get("main_topic"),
            "emotion": r.get("emotion"),
            "source": r.get("source"),
            "date": r.get("date"),
        }
        for r in analyzed[:50]
    ]

    return {
        "total_records": len(records),
        "analyzed_records": total,
        "summary": {
            "total": total,
            "positive": counts["positive"],
            "neutral": counts["neutral"],
            "negative": counts["negative"],
            "positive_pct": pos_pct,
            "neutral_pct": neu_pct,
            "negative_pct": neg_pct,
        },
        "over_time": over_time,
        "sources": sources,
        "examples": examples,
    }

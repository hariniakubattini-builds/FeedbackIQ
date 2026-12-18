from collections import defaultdict
from typing import Optional

from fastapi import APIRouter, Depends, Query

from backend.database.operations import list_actions, list_datasets, list_feedback_records
from backend.routes.auth_routes import get_current_user
from backend.services.historical_analyzer import compute_historical_comparison
from backend.services.issue_ranker import compute_issue_ranking
from backend.services.sentiment_analyzer import compute_sentiment_summary
from backend.services.trend_analyzer import compute_trends

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary")
def get_dashboard_summary(
    range_key: Optional[str] = Query(default="30d", alias="range"),
    search: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["id"]
    records = list_feedback_records(user_id=user_id, range_key=range_key, search=search)
    datasets = list_datasets(user_id)

    sample_flags = {bool(r.get("is_sample")) for r in records}
    if not records:
        data_origin = "none"
    elif sample_flags == {True}:
        data_origin = "sample"
    elif sample_flags == {False}:
        data_origin = "uploaded"
    else:
        data_origin = "mixed"

    # Volume trend & source totals directly from feedback_records
    by_date: dict[str, int] = defaultdict(int)
    by_source: dict[str, int] = defaultdict(int)
    for r in records:
        by_date[str(r.get("date") or "Unknown")[:10]] += 1
        by_source[r.get("source") or "General"] += 1

    volume_trend = [{"period": dt, "count": cnt} for dt, cnt in sorted(by_date.items())]
    sources = [
        {"source": src, "count": cnt}
        for src, cnt in sorted(by_source.items(), key=lambda x: -x[1])
    ]

    sentiment_res = compute_sentiment_summary(user_id=user_id, range_key=range_key, search=search)
    issue_res = compute_issue_ranking(user_id=user_id, range_key=range_key, search=search)
    historical_res = compute_historical_comparison(user_id=user_id, period="month")
    trend_res = compute_trends(user_id=user_id, range_key=range_key)
    actions = list_actions(user_id=user_id, search=search)

    highlights = []
    for item in trend_res["calculated_trends"]["increasing"][:2]:
        highlights.append(
            {
                "direction": "up",
                "label": "Increasing Issue",
                "detail": f"{item['issue_name']} rose from {item['early_count']} to {item['recent_count']} mentions.",
            }
        )
    for item in trend_res["calculated_trends"]["decreasing"][:1]:
        highlights.append(
            {
                "direction": "down",
                "label": "Improving Issue",
                "detail": f"{item['issue_name']} dropped from {item['early_count']} to {item['recent_count']} mentions.",
            }
        )
    for item in trend_res["calculated_trends"]["emerging"][:1]:
        highlights.append(
            {
                "direction": "emerging",
                "label": "Emerging Issue",
                "detail": f"{item['issue_name']} newly appeared with {item['recent_count']} mentions.",
            }
        )

    analyzed_count = sentiment_res["analyzed_records"]
    if len(records) > 0 and analyzed_count == 0:
        ai_note = (
            f"{len(records)} feedback records loaded, not yet analyzed. "
            "Run AI Analysis on Upload Feedback or via /api/analysis/run to classify sentiments and issues."
        )
    elif analyzed_count > 0:
        s = sentiment_res["summary"]
        ai_note = (
            f"{s['positive_pct']}% positive, {s['neutral_pct']}% neutral, {s['negative_pct']}% negative "
            f"across {analyzed_count} analyzed records."
        )
    else:
        ai_note = ""

    return {
        "total_feedback": len(records),
        "analyzed_feedback": analyzed_count,
        "dataset_count": len(datasets),
        "data_origin": data_origin,
        "sentiment": sentiment_res["summary"],
        "sources": sources,
        "volume_trend": volume_trend,
        "top_issues": issue_res["issues"][:5],
        "historical": {
            **historical_res["metrics"],
            "series": historical_res["series"],
        },
        "trend_highlights": highlights,
        "actions": actions,
        "ai_sentiment_note": ai_note,
    }

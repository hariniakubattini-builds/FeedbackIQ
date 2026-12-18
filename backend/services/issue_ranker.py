"""Issue aggregation, ranking, and supporting evidence lookup."""

from collections import defaultdict
from typing import Any, Optional

from backend.database.operations import list_feedback_records, list_recommendations


def _severity_weight(sev: str) -> int:
    s = str(sev or "").strip().lower()
    if s == "high" or s == "critical":
        return 3
    if s == "medium":
        return 2
    return 1


def compute_issue_ranking(
    user_id: int,
    range_key: Optional[str] = None,
    search: Optional[str] = None,
) -> dict[str, Any]:
    records = list_feedback_records(user_id=user_id, range_key=range_key, search=search)
    analyzed = [
        r
        for r in records
        if r.get("customer_issue")
        and str(r["customer_issue"]).strip().lower() not in {"none", "no issue", "n/a", ""}
    ]

    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in analyzed:
        issue_name = str(r["customer_issue"]).strip()
        grouped[issue_name].append(r)

    total_mentions = sum(len(v) for v in grouped.values())
    ranked: list[dict[str, Any]] = []

    for issue_name, items in grouped.items():
        freq = len(items)
        highest_sev = max(items, key=lambda x: _severity_weight(x.get("severity", "Medium"))).get(
            "severity", "Medium"
        )
        priority = "High" if (freq >= 4 or str(highest_sev).lower() == "high") else ("Medium" if freq >= 2 else "Low")
        share_pct = round((freq / total_mentions) * 100, 1) if total_mentions else 0.0

        ranked.append(
            {
                "id": issue_name.lower().replace(" ", "-"),
                "issue_name": issue_name,
                "frequency": freq,
                "share_pct": share_pct,
                "severity": highest_sev,
                "priority": priority,
                "examples": [
                    {
                        "id": it["id"],
                        "feedback_id": it["feedback_id"],
                        "feedback_text": it["feedback_text"],
                        "source": it.get("source"),
                        "date": it.get("date"),
                        "sentiment": it.get("sentiment"),
                    }
                    for it in items[:10]
                ],
            }
        )

    ranked.sort(key=lambda x: (-x["frequency"], -_severity_weight(x["severity"])))
    recommendations = list_recommendations(user_id)

    return {
        "issues": ranked,
        "total_mentions": total_mentions,
        "recommendations": recommendations,
    }

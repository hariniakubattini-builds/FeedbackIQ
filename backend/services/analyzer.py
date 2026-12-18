"""Batched Groq AI feedback analysis pipeline with SQLite persistence."""

import json
from typing import Any, Optional

from backend.database.operations import (
    add_memory_log,
    list_feedback_records,
    list_recommendations,
    replace_issues_and_recommendations,
    save_analysis_results,
)
from backend.integrations.groq_client import GroqServiceError, groq_client
from backend.integrations.hindsight_memory import hindsight_memory
from backend.services.issue_detector import normalize_analyzed_item
from backend.services.issue_ranker import compute_issue_ranking
from backend.services.recommendation_engine import generate_dataset_synthesis_and_recommendations
from backend.services.sentiment_analyzer import compute_sentiment_summary

BATCH_SYSTEM_PROMPT = """You are FeedbackIQ, an expert customer feedback analyst.
Analyze each feedback item provided in the JSON array and return a strict JSON object:
{
  "items": [
    {
      "record_id": 123,
      "sentiment": "Positive | Neutral | Negative",
      "main_topic": "Short 2-4 word topic (e.g., Checkout & Billing, Delivery Speed, Customer Support)",
      "customer_issue": "Canonical short issue label if a problem exists (e.g., Payment Failures, Slow Delivery, Slow Application Loading, Login Problems, Poor Customer Support) or 'None' if purely positive/no issue",
      "severity": "High | Medium | Low",
      "emotion": "One-word emotion (e.g., Frustrated, Delighted, Confused, Relieved, Disappointed, Neutral)",
      "summary": "Concise 1-sentence summary of the customer's feedback"
    }
  ]
}
Rules:
- Keep canonical issue names consistent across similar complaints so repeated issues group cleanly.
- Return an entry for EVERY record_id in the input batch.
- Output valid JSON only."""


def run_feedback_analysis(
    user_id: int,
    dataset_id: Optional[int] = None,
    batch_size: int = 15,
) -> dict[str, Any]:
    """Run batched Groq AI analysis on unanalyzed feedback records and update insights."""
    if not groq_client.is_configured():
        return {
            "dataset_id": dataset_id,
            "analyzed_count": 0,
            "provider": f"groq:{groq_client.model}",
            "ai_available": False,
            "hindsight_status": hindsight_memory.get_status()["message"],
            "dataset_summary": {},
            "recommendations": [],
            "message": "GROQ_API_KEY is not configured in .env. Add GROQ_API_KEY to run AI analysis.",
        }

    unanalyzed = list_feedback_records(
        user_id=user_id,
        dataset_id=dataset_id,
        unanalyzed_only=True,
    )
    all_records = list_feedback_records(user_id=user_id, dataset_id=dataset_id)

    if not all_records:
        return {
            "dataset_id": dataset_id,
            "analyzed_count": 0,
            "provider": f"groq:{groq_client.model}",
            "ai_available": True,
            "hindsight_status": hindsight_memory.get_status()["message"],
            "dataset_summary": {},
            "recommendations": [],
            "message": "No feedback records found to analyze. Upload a CSV or load the sample dataset first.",
        }

    analyzed_total = 0
    if unanalyzed:
        for i in range(0, len(unanalyzed), batch_size):
            batch = unanalyzed[i : i + batch_size]
            valid_ids = {int(r["id"]) for r in batch}
            payload = [
                {
                    "record_id": r["id"],
                    "source": r.get("source", ""),
                    "product": r.get("product", ""),
                    "date": r.get("date", ""),
                    "feedback_text": r["feedback_text"],
                }
                for r in batch
            ]
            raw_json = groq_client.chat_json(
                system_prompt=BATCH_SYSTEM_PROMPT,
                user_prompt=f"Analyze these feedback records:\n{json.dumps(payload)}",
                temperature=0.1,
            )
            raw_items = raw_json.get("items") or []
            normalized = []
            for item in raw_items:
                if isinstance(item, dict):
                    clean = normalize_analyzed_item(item, valid_ids)
                    if clean:
                        normalized.append(clean)

            if not normalized:
                raise GroqServiceError("Groq returned no valid analyzed items for the batch.")

            batch_ds_id = dataset_id or int(batch[0]["dataset_id"])
            analyzed_total += save_analysis_results(
                user_id=user_id,
                dataset_id=batch_ds_id,
                items=normalized,
                provider=f"groq:{groq_client.model}",
            )

    # Recompute ranked issues & sentiment across all analyzed records
    sentiment_res = compute_sentiment_summary(user_id=user_id)
    issue_res = compute_issue_ranking(user_id=user_id)
    ranked_issues = issue_res["issues"]

    # Recall relevant past context from Hindsight (if available)
    recalled = hindsight_memory.recall(
        query="previous customer issues sentiment trends recommendations",
        limit=5,
        user_id=user_id,
    )
    recalled_texts = [m["content"] for m in recalled.get("memories", [])]

    refreshed_records = list_feedback_records(user_id=user_id)
    synthesis = generate_dataset_synthesis_and_recommendations(
        issues=ranked_issues,
        sentiment_summary=sentiment_res["summary"],
        sample_records=refreshed_records,
        recalled_context=recalled_texts,
    )

    replace_issues_and_recommendations(
        user_id=user_id,
        dataset_id=dataset_id,
        issues=ranked_issues,
        recommendations=synthesis["recommendations"],
    )

    # Retain summary into Hindsight (truthfully logs whether Hindsight succeeded)
    top_issue_str = ", ".join(
        f"{iss['issue_name']} ({iss['frequency']})" for iss in ranked_issues[:5]
    ) or "No major issues"
    memory_summary = (
        f"Analyzed {sentiment_res['summary']['total']} feedback records: "
        f"{sentiment_res['summary']['positive_pct']}% positive, "
        f"{sentiment_res['summary']['negative_pct']}% negative. "
        f"Top repeated issues: {top_issue_str}."
    )
    retain_res = hindsight_memory.retain(
        content=memory_summary,
        metadata={"user_id": user_id, "dataset_id": dataset_id or 0, "type": "analysis_summary"},
        user_id=user_id,
    )
    add_memory_log(
        user_id=user_id,
        category="analysis_summary",
        content=memory_summary,
        stored_in_hindsight=bool(retain_res.get("stored_in_hindsight")),
        hindsight_status=str(retain_res.get("status", "unknown")),
    )

    return {
        "dataset_id": dataset_id,
        "analyzed_count": analyzed_total or sentiment_res["analyzed_records"],
        "provider": f"groq:{groq_client.model}",
        "ai_available": True,
        "hindsight_status": str(retain_res.get("status", "unavailable")),
        "dataset_summary": {
            "most_repeated_issues": synthesis["most_repeated_issues"],
            "common_complaints": synthesis["common_complaints"],
            "positive_patterns": synthesis["positive_patterns"],
            "satisfaction_patterns": synthesis["satisfaction_patterns"],
            "emerging_trends": synthesis["emerging_trends"],
        },
        "recommendations": list_recommendations(user_id),
        "message": (
            f"Successfully analyzed {analyzed_total} new record(s) and synthesized "
            f"{len(synthesis['recommendations'])} grounded recommendation(s)."
        ),
    }

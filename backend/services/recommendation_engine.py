"""Grounded business recommendation engine powered by Groq structured output."""

from typing import Any

from backend.integrations.groq_client import GroqServiceError, groq_client


RECOMMENDATION_SYSTEM_PROMPT = """You are FeedbackIQ's senior customer intelligence strategist.
Analyze the provided issue counts, sentiment breakdown, and real customer feedback excerpts.
Return a strict JSON object with this exact schema:
{
  "most_repeated_issues": ["string"],
  "common_complaints": ["string"],
  "positive_patterns": ["string"],
  "satisfaction_patterns": ["string"],
  "emerging_trends": ["string"],
  "recommendations": [
    {
      "problem_identified": "Short clear problem title",
      "supporting_evidence": "Specific metric or customer quote summary from the provided input",
      "suggested_improvement": "Concrete, practical business or product action",
      "priority": "High | Medium | Low",
      "expected_impact": "Measurable business impact",
      "related_issue": "Matching issue name"
    }
  ]
}
Rules:
- Every recommendation MUST be grounded strictly in the provided feedback data and issue counts.
- Do not invent metrics or issues not present in the input.
- Generate 3 to 6 high-value, non-generic recommendations."""


def generate_dataset_synthesis_and_recommendations(
    issues: list[dict[str, Any]],
    sentiment_summary: dict[str, Any],
    sample_records: list[dict[str, Any]],
    recalled_context: list[str] | None = None,
) -> dict[str, Any]:
    """Use Groq to synthesize dataset-wide patterns and grounded recommendations."""
    if not groq_client.is_configured():
        raise GroqServiceError("GROQ_API_KEY is not configured.")

    payload_context = {
        "sentiment_summary": sentiment_summary,
        "top_issues": [
            {
                "issue_name": i["issue_name"],
                "frequency": i["frequency"],
                "severity": i["severity"],
                "sample_quotes": [ex["feedback_text"] for ex in i.get("examples", [])[:3]],
            }
            for i in issues[:8]
        ],
        "positive_excerpts": [
            r["feedback_text"]
            for r in sample_records
            if str(r.get("sentiment", "")).lower() == "positive"
        ][:6],
        "historical_memory_context": recalled_context or [],
    }

    user_prompt = (
        "Synthesize patterns and actionable recommendations from this analyzed customer feedback dataset:\n"
        f"{payload_context}"
    )

    result = groq_client.chat_json(
        system_prompt=RECOMMENDATION_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        temperature=0.2,
    )

    raw_recs = result.get("recommendations") or []
    validated_recs: list[dict[str, Any]] = []
    for rec in raw_recs:
        if not isinstance(rec, dict):
            continue
        problem = str(rec.get("problem_identified") or "").strip()
        improvement = str(rec.get("suggested_improvement") or "").strip()
        if not problem or not improvement:
            continue
        prio = str(rec.get("priority") or "Medium").strip().capitalize()
        if prio not in {"High", "Medium", "Low"}:
            prio = "Medium"
        validated_recs.append(
            {
                "problem_identified": problem[:200],
                "supporting_evidence": str(rec.get("supporting_evidence") or "").strip()[:500],
                "suggested_improvement": improvement[:600],
                "priority": prio,
                "expected_impact": str(rec.get("expected_impact") or "").strip()[:300],
                "related_issue": str(rec.get("related_issue") or problem).strip()[:120],
            }
        )

    return {
        "most_repeated_issues": [str(x) for x in (result.get("most_repeated_issues") or [])[:6]],
        "common_complaints": [str(x) for x in (result.get("common_complaints") or [])[:6]],
        "positive_patterns": [str(x) for x in (result.get("positive_patterns") or [])[:6]],
        "satisfaction_patterns": [str(x) for x in (result.get("satisfaction_patterns") or [])[:6]],
        "emerging_trends": [str(x) for x in (result.get("emerging_trends") or [])[:6]],
        "recommendations": validated_recs,
    }

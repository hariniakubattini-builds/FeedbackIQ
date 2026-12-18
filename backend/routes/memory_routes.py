import json
from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from backend.database.operations import (
    add_memory_log,
    list_actions,
    list_memory_logs,
    list_recommendations,
)
from backend.integrations.groq_client import GroqServiceError, groq_client
from backend.integrations.hindsight_memory import hindsight_memory
from backend.routes.auth_routes import get_current_user
from backend.services.historical_analyzer import compute_historical_comparison
from backend.services.issue_ranker import compute_issue_ranking
from backend.services.sentiment_analyzer import compute_sentiment_summary

router = APIRouter(prefix="/api/memory", tags=["Memory & AI Insights"])


class RetainRequest(BaseModel):
    content: str = Field(min_length=3, max_length=3000)
    category: str = Field(default="business_context", max_length=80)


class RecallRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    limit: int = Field(default=8, ge=1, le=25)


class ReflectRequest(BaseModel):
    topic: str = Field(
        default="recurring customer issues, sentiment shifts, and unresolved recommendations",
        max_length=500,
    )


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    history: list[dict[str, Any]] = Field(default_factory=list)


def _build_grounded_context(user_id: int) -> dict[str, Any]:
    sentiment = compute_sentiment_summary(user_id=user_id)
    issues = compute_issue_ranking(user_id=user_id)
    historical = compute_historical_comparison(user_id=user_id, period="month")
    recommendations = list_recommendations(user_id)
    actions = list_actions(user_id)
    logs = list_memory_logs(user_id, limit=20)

    return {
        "sentiment": sentiment["summary"],
        "total_feedback": sentiment["total_records"],
        "top_issues": [
            {
                "issue_name": i["issue_name"],
                "frequency": i["frequency"],
                "severity": i["severity"],
                "priority": i["priority"],
            }
            for i in issues["issues"][:8]
        ],
        "historical_month_vs_prev": historical["metrics"],
        "improvements": historical["improvements"],
        "deteriorations": historical["deteriorations"],
        "recommendations": [
            {
                "problem": r["problem_identified"],
                "improvement": r["suggested_improvement"],
                "priority": r["priority"],
            }
            for r in recommendations[:8]
        ],
        "actions": [
            {
                "title": a["title"],
                "status": a["status"],
                "priority": a["priority"],
                "related_issue": a.get("related_issue", ""),
            }
            for a in actions[:12]
        ],
        "memory_timeline": [
            {"category": l["category"], "content": l["content"], "created_at": l["created_at"]}
            for l in logs[:10]
        ],
    }


def _fallback_grounded_answer(question: str, ctx: dict[str, Any], recalled: list[dict[str, Any]]) -> str:
    q = question.lower()
    total = ctx["total_feedback"]
    if total == 0 and not recalled and not ctx["memory_timeline"]:
        return (
            "No feedback datasets or memories are stored yet. Upload a feedback CSV or load the sample "
            "dataset and run analysis so I can answer with actual customer data."
        )

    parts: list[str] = []
    if any(w in q for w in ("common", "issue", "problem", "top", "recurring", "unresolved")):
        if ctx["top_issues"]:
            top_str = "; ".join(
                f"{i['issue_name']} ({i['frequency']} mentions, {i['severity']} severity)"
                for i in ctx["top_issues"][:5]
            )
            parts.append(f"Top identified issues from stored data: {top_str}.")
        if ctx["deteriorations"]:
            det_str = ", ".join(
                f"{d['issue_name']} ({d['previous_count']} -> {d['current_count']})"
                for d in ctx["deteriorations"][:3]
            )
            parts.append(f"Issues increasing compared to the previous period: {det_str}.")
        unresolved = [a for a in ctx["actions"] if a["status"] != "completed"]
        if unresolved:
            parts.append(
                "Open/unresolved action items: "
                + "; ".join(f"{a['title']} [{a['status']}]" for a in unresolved[:4])
                + "."
            )

    if any(w in q for w in ("sentiment", "improve", "better", "worse", "satisfaction")):
        s = ctx["sentiment"]
        hm = ctx["historical_month_vs_prev"]
        parts.append(
            f"Current sentiment across {s['total']} analyzed records is {s['positive_pct']}% positive, "
            f"{s['neutral_pct']}% neutral, and {s['negative_pct']}% negative. "
            f"Month-over-month positive sentiment shift: {hm['positive_change_pct']:+.1f}% pts."
        )

    if any(w in q for w in ("recommend", "action", "fix", "suggest")):
        if ctx["recommendations"]:
            rec_str = "; ".join(
                f"{r['problem']}: {r['improvement']} ({r['priority']})"
                for r in ctx["recommendations"][:4]
            )
            parts.append(f"Recorded recommendations: {rec_str}.")
        else:
            parts.append("No AI recommendations have been stored yet.")

    if not parts:
        s = ctx["sentiment"]
        parts.append(
            f"Across {total} stored feedback record(s) ({s['total']} analyzed), "
            f"positive sentiment is {s['positive_pct']}% and negative is {s['negative_pct']}%."
        )
        if ctx["top_issues"]:
            parts.append(
                "Leading issues: " + ", ".join(f"{i['issue_name']} ({i['frequency']})" for i in ctx["top_issues"][:3]) + "."
            )

    if recalled:
        parts.append("Recalled memories: " + " | ".join(m["content"][:160] for m in recalled[:3]))

    return "\n\n".join(parts)


@router.get("/insights")
def get_insights_overview(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    return {
        "hindsight_status": hindsight_memory.get_status(),
        "timeline": list_memory_logs(user_id, limit=30),
        "issues": compute_issue_ranking(user_id=user_id)["issues"],
        "recommendations": list_recommendations(user_id),
    }


@router.post("/retain")
def retain_memory(req: RetainRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    res = hindsight_memory.retain(
        content=req.content.strip(),
        metadata={"category": req.category, "user_id": str(user_id)},
        user_id=user_id,
    )
    add_memory_log(
        user_id=user_id,
        category=req.category,
        content=req.content.strip(),
        stored_in_hindsight=bool(res.get("stored_in_hindsight")),
        hindsight_status=str(res.get("status", "unknown")),
    )
    return {
        "stored_in_hindsight": bool(res.get("stored_in_hindsight")),
        "hindsight_status": res.get("status"),
        "error": res.get("error"),
    }


@router.post("/recall")
def recall_memory(req: RecallRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    res = hindsight_memory.recall(query=req.query.strip(), limit=req.limit, user_id=user_id)
    memories = list(res.get("memories") or [])

    if not res.get("hindsight_used"):
        # Surface matching local memory logs clearly labeled as local_log (not Hindsight)
        q_lower = req.query.strip().lower()
        local_logs = list_memory_logs(user_id, limit=40)
        for log in local_logs:
            if q_lower in log["content"].lower() or q_lower in log["category"].lower():
                memories.append(
                    {
                        "id": log["id"],
                        "content": log["content"],
                        "type": log["category"],
                        "created_at": log["created_at"],
                        "source": "local_memory_log",
                    }
                )
        memories = memories[: req.limit]

    return {
        "memories": memories,
        "hindsight_used": bool(res.get("hindsight_used")),
        "hindsight_status": res.get("status"),
    }


@router.post("/reflect")
def reflect_memory(req: ReflectRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    ctx = _build_grounded_context(user_id)

    h_res = hindsight_memory.reflect(
        query=req.topic,
        context=json.dumps(ctx)[:3000],
        user_id=user_id,
    )
    if h_res.get("hindsight_used") and h_res.get("reflection"):
        return {
            "reflection": h_res["reflection"],
            "source": "Hindsight Reflect",
            "hindsight_used": True,
        }

    # If Hindsight daemon is unavailable, synthesize reflection truthfully using Groq + SQLite (or deterministic summary)
    if groq_client.is_configured():
        try:
            text = groq_client.chat_text(
                system_prompt=(
                    "You are FeedbackIQ's reflection engine. Given structured SQLite analytics and memory logs, "
                    "write a concise 3-4 sentence contextual reflection about recurring customer problems, "
                    "sentiment trajectory, and priority actions. Only state numbers present in the data."
                ),
                user_prompt=f"Topic: {req.topic}\nGrounded Data: {json.dumps(ctx)}",
                temperature=0.2,
            )
            return {
                "reflection": text,
                "source": f"Groq + SQLite ({h_res.get('status', 'Hindsight unavailable')})",
                "hindsight_used": False,
            }
        except GroqServiceError:
            pass

    return {
        "reflection": _fallback_grounded_answer(req.topic, ctx, []),
        "source": f"SQLite Summary ({h_res.get('status', 'Hindsight unavailable')})",
        "hindsight_used": False,
    }


@router.post("/chat")
def memory_chat(req: ChatRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    ctx = _build_grounded_context(user_id)
    recalled_res = hindsight_memory.recall(query=req.question.strip(), limit=6, user_id=user_id)
    recalled_memories = recalled_res.get("memories") or []

    if groq_client.is_configured():
        try:
            answer = groq_client.chat_text(
                system_prompt=(
                    "You are FeedbackIQ's AI Memory Assistant. Answer the user's question strictly using the "
                    "provided SQLite analytics, action statuses, and recalled Hindsight memories. "
                    "If data is not present, state that clearly instead of guessing."
                ),
                user_prompt=(
                    f"Question: {req.question}\n\n"
                    f"Recalled Hindsight Memories: {json.dumps(recalled_memories)}\n\n"
                    f"SQLite Structured Context: {json.dumps(ctx)}"
                ),
                temperature=0.2,
            )
            return {
                "answer": answer,
                "recalled_memories": recalled_memories,
                "hindsight_used": bool(recalled_res.get("hindsight_used")),
                "hindsight_status": recalled_res.get("status"),
            }
        except GroqServiceError:
            pass

    answer = _fallback_grounded_answer(req.question, ctx, recalled_memories)
    return {
        "answer": answer,
        "recalled_memories": recalled_memories,
        "hindsight_used": bool(recalled_res.get("hindsight_used")),
        "hindsight_status": recalled_res.get("status"),
    }

from fastapi import APIRouter, Depends, HTTPException

from backend.database.operations import list_feedback_records, list_recommendations
from backend.integrations.groq_client import GroqServiceError, groq_client
from backend.routes.auth_routes import get_current_user
from backend.schemas.analysis_schema import AnalysisRunRequest
from backend.services.analyzer import run_feedback_analysis
from backend.services.issue_ranker import compute_issue_ranking
from backend.services.sentiment_analyzer import compute_sentiment_summary

router = APIRouter(prefix="/api/analysis", tags=["Analysis"])


@router.post("/run")
def trigger_analysis(
    payload: AnalysisRunRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        result = run_feedback_analysis(
            user_id=current_user["id"],
            dataset_id=payload.dataset_id,
            batch_size=payload.batch_size,
        )
    except GroqServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    if not result["ai_available"]:
        raise HTTPException(status_code=503, detail=result["message"])
    return result


@router.get("/results")
def get_analysis_results(
    dataset_id: int | None = None,
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["id"]
    records = list_feedback_records(user_id=user_id, dataset_id=dataset_id)
    sentiment = compute_sentiment_summary(user_id=user_id)
    issues = compute_issue_ranking(user_id=user_id)
    recommendations = list_recommendations(user_id=user_id)

    return {
        "groq_status": groq_client.get_status(),
        "total_records": len(records),
        "analyzed_records": sentiment["analyzed_records"],
        "sentiment": sentiment["summary"],
        "issues": issues["issues"],
        "recommendations": recommendations,
        "records": records,
    }

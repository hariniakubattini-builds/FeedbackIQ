from typing import Optional
from fastapi import APIRouter, Depends, Query

from backend.routes.auth_routes import get_current_user
from backend.services.sentiment_analyzer import compute_sentiment_summary

router = APIRouter(prefix="/api/sentiment", tags=["Sentiment"])


@router.get("/summary")
def get_sentiment_summary(
    range_key: Optional[str] = Query(default=None, alias="range"),
    source: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    return compute_sentiment_summary(
        user_id=current_user["id"],
        range_key=range_key,
        source=source,
    )

from typing import Optional
from fastapi import APIRouter, Depends, Query

from backend.routes.auth_routes import get_current_user
from backend.services.trend_analyzer import compute_trends

router = APIRouter(prefix="/api/trends", tags=["Trends"])


@router.get("")
def get_trends(
    range_key: Optional[str] = Query(default=None, alias="range"),
    filter_mode: str = Query(default="all", alias="filter"),
    current_user: dict = Depends(get_current_user),
):
    return compute_trends(
        user_id=current_user["id"],
        range_key=range_key,
        trend_filter=filter_mode,
    )

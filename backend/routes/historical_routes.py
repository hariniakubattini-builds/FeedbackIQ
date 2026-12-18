from typing import Optional
from fastapi import APIRouter, Depends, Query

from backend.routes.auth_routes import get_current_user
from backend.services.historical_analyzer import compute_historical_comparison

router = APIRouter(prefix="/api/historical", tags=["Historical"])


@router.get("/comparison")
def get_historical_comparison(
    period: str = Query(default="month"),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    return compute_historical_comparison(
        user_id=current_user["id"],
        period=period,
        start_date=start_date,
        end_date=end_date,
    )

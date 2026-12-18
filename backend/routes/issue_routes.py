from typing import Optional
from fastapi import APIRouter, Depends, Query

from backend.routes.auth_routes import get_current_user
from backend.services.issue_ranker import compute_issue_ranking

router = APIRouter(prefix="/api/issues", tags=["Issues"])


@router.get("")
def get_issues(
    range_key: Optional[str] = Query(default=None, alias="range"),
    search: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    return compute_issue_ranking(
        user_id=current_user["id"],
        range_key=range_key,
        search=search,
    )


@router.get("/ranking")
def get_issues_ranking(
    range_key: Optional[str] = Query(default=None, alias="range"),
    search: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    return compute_issue_ranking(
        user_id=current_user["id"],
        range_key=range_key,
        search=search,
    )

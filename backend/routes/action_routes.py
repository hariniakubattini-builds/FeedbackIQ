from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from backend.routes.auth_routes import get_current_user
from backend.schemas.action_schema import ActionCreate, ActionUpdate
from backend.services.action_manager import add_action, edit_action, get_actions, remove_action

router = APIRouter(prefix="/api/actions", tags=["Actions"])


@router.get("")
def list_user_actions(
    priority: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    actions = get_actions(
        current_user["id"],
        priority=priority,
        status=status_filter,
        search=search,
    )
    return {"actions": actions}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_user_action(
    payload: ActionCreate,
    current_user: dict = Depends(get_current_user),
):
    created = add_action(current_user["id"], payload.model_dump())
    return created


@router.put("/{action_id}")
def update_user_action(
    action_id: int,
    payload: ActionUpdate,
    current_user: dict = Depends(get_current_user),
):
    updated = edit_action(current_user["id"], action_id, payload.model_dump(exclude_none=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Action item not found.")
    return updated


@router.delete("/{action_id}")
def delete_user_action(
    action_id: int,
    current_user: dict = Depends(get_current_user),
):
    deleted = remove_action(current_user["id"], action_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Action item not found.")
    return {"deleted": True, "id": action_id}

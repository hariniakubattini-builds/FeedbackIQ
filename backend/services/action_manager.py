"""Action tracking service backed by SQLite CRUD operations + Hindsight completion memory."""

from typing import Optional
from backend.database import operations
from backend.integrations.hindsight_memory import hindsight_memory


def get_actions(
    user_id: int,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
) -> list[dict]:
    return operations.list_actions(user_id, priority=priority, status=status, search=search)


def add_action(user_id: int, payload: dict) -> dict:
    return operations.create_action(user_id, payload)


def edit_action(user_id: int, action_id: int, payload: dict) -> Optional[dict]:
    updated = operations.update_action(user_id, action_id, payload)
    if updated and str(updated.get("status", "")).lower() == "completed":
        summary = (
            f"Completed improvement action: '{updated['title']}' "
            f"(priority: {updated.get('priority', 'Medium')}, "
            f"issue: {updated.get('related_issue') or 'general'}, "
            f"owner: {updated.get('assignee') or 'team'})."
        )
        retain_res = hindsight_memory.retain(
            content=summary,
            metadata={"type": "completed_action", "action_id": str(action_id)},
            user_id=user_id,
        )
        operations.add_memory_log(
            user_id=user_id,
            category="completed_action",
            content=summary,
            stored_in_hindsight=bool(retain_res.get("stored_in_hindsight")),
            hindsight_status=str(retain_res.get("status", "unknown")),
        )
    return updated


def remove_action(user_id: int, action_id: int) -> bool:
    return operations.delete_action(user_id, action_id)

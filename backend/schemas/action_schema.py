from typing import Optional
from pydantic import BaseModel, Field


class ActionCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str = Field(default="", max_length=2000)
    priority: str = Field(default="Medium")
    status: str = Field(default="pending")
    assignee: Optional[str] = ""
    due_date: Optional[str] = ""
    related_issue: Optional[str] = ""


class ActionUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[str] = None
    related_issue: Optional[str] = None


class ActionOut(BaseModel):
    id: int
    user_id: int
    title: str
    description: str
    priority: str
    status: str
    assignee: str
    due_date: str
    related_issue: str
    created_at: str
    updated_at: str

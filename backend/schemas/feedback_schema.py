from typing import Optional
from pydantic import BaseModel, Field


class FeedbackRecordOut(BaseModel):
    id: int
    dataset_id: int
    feedback_id: str
    customer_id: Optional[str] = None
    feedback_text: str
    date: Optional[str] = None
    source: str = "General"
    product: str = "Core"
    is_sample: bool = False
    sentiment: Optional[str] = None
    topic: Optional[str] = None
    issue: Optional[str] = None
    severity: Optional[str] = None
    emotion: Optional[str] = None
    summary: Optional[str] = None


class UploadResponse(BaseModel):
    dataset_id: int
    filename: str
    rows_imported: int
    rows_skipped: int = 0
    is_sample: bool = False
    mapped_columns: dict[str, str] = Field(default_factory=dict)
    message: str

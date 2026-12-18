from typing import Any, Optional
from pydantic import BaseModel, Field


class AnalysisRunRequest(BaseModel):
    dataset_id: Optional[int] = None
    batch_size: int = Field(default=15, ge=5, le=30)


class AnalyzedItemSchema(BaseModel):
    record_id: int
    sentiment: str
    main_topic: str
    customer_issue: str
    severity: str
    emotion: str
    summary: str


class RecommendationOut(BaseModel):
    id: Optional[int] = None
    problem_identified: str
    supporting_evidence: str = ""
    suggested_improvement: str
    priority: str = "Medium"
    expected_impact: str = ""
    related_issue: str = ""


class AnalysisRunResponse(BaseModel):
    dataset_id: Optional[int] = None
    analyzed_count: int
    provider: str
    ai_available: bool
    hindsight_status: str
    dataset_summary: dict[str, Any] = Field(default_factory=dict)
    recommendations: list[RecommendationOut] = Field(default_factory=list)
    message: str

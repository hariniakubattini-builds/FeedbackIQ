from typing import Any
from pydantic import BaseModel, Field


class SentimentBreakdown(BaseModel):
    positive: int = 0
    neutral: int = 0
    negative: int = 0
    positive_pct: float = 0.0
    neutral_pct: float = 0.0
    negative_pct: float = 0.0


class DashboardSummaryResponse(BaseModel):
    total_feedback: int = 0
    dataset_count: int = 0
    data_origin: str = "none"
    sentiment: SentimentBreakdown = Field(default_factory=SentimentBreakdown)
    sources: list[dict[str, Any]] = Field(default_factory=list)
    volume_trend: list[dict[str, Any]] = Field(default_factory=list)
    top_issues: list[dict[str, Any]] = Field(default_factory=list)
    historical: dict[str, Any] = Field(default_factory=dict)
    trend_highlights: list[dict[str, Any]] = Field(default_factory=list)
    actions: list[dict[str, Any]] = Field(default_factory=list)
    ai_sentiment_note: str = ""

from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

class VisualSummaryInput(BaseModel):
    type: str
    title: str
    data: List[Dict[str, Any]]
    xField: Optional[str]
    yField: Optional[str]
    aggregate: Optional[str]

class VisualizationSummaryRequest(BaseModel):
    file_id: Optional[str] = None
    visuals: List[VisualSummaryInput]

class VisualizationSummaryResponse(BaseModel):
    summary: str
    insights: List[str]
    correlations: List[Dict[str, Any]]
    trends: List[Dict[str, Any]]
    recommendations: List[str]
    generated_at: datetime = datetime.now()
    confidence_score: float
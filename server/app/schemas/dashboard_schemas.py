from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional, Union
from datetime import datetime, timedelta

from app.models.dashboard_model import *  # Reuse existing models/enums from dashboard_model.py

class QueryRequest(BaseModel):
    query: str
    file_id: Optional[str] = None
    use_cleaned_data: bool = True
    filters: Optional[FilterOptions] = None

class ChartDataPointResponse(ChartDataPoint):
    formatted_value: Optional[str] = None  # Extra field used in visualization data formatting

class SaveDashboardRequest(BaseModel):
    title: str
    description: Optional[str] = None
    file_id: str
    visuals: List[Dict[str, Any]]
    layout: List[Dict[str, Any]]
    filters: Optional[Dict[str, Any]] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class SaveDashboardResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    file_id: str
    visuals: List[Dict[str, Any]]
    layout: List[Dict[str, Any]]
    filters: Optional[Dict[str, Any]]
    created_at: datetime
    updated_at: datetime

class VisualizationResponse(Visualization):
    data: List[ChartDataPointResponse]  # Uses the extended ChartDataPointResponse

class QueryInterpretationResponse(QueryInterpretation):
    pass  # Can extend with API-specific fields if needed in the future

class AIInsightResponse(AIInsight):
    pass  # Can extend with API-specific fields if needed in the future

class SuggestedQueryResponse(BaseModel):
    query: str
    description: str
    expected_chart_type: ChartType
    relevance_score: float

class DataSummaryResponse(DataSummary):
    data_sources: List[Dict[str, Any]] = []  # Extra field used in _get_data_summary
    data_quality_score: float = 0.0  # Extra field used in _get_data_summary

class QueryAnalysisResponse(BaseModel):
    interpretation: QueryInterpretationResponse
    visualization: VisualizationResponse
    insights: List[AIInsightResponse]
    suggested_follow_ups: List[SuggestedQueryResponse]
    processing_time: float
    data_source_info: Dict[str, Any]

class DashboardAnalyticsResponse(BaseModel):
    summary: DataSummaryResponse
    visualizations: List[VisualizationResponse]
    insights: List[AIInsightResponse]
    suggested_queries: List[SuggestedQueryResponse]
    query_history: List[str]
    active_filters: FilterOptions

class BulkQueryRequest(BaseModel):
    queries: List[QueryRequest]

class BulkQueryResponse(BaseModel):
    results: List[QueryAnalysisResponse]
    failed_queries: List[Dict[str, Any]]
    processing_time: float
    success_count: int
    failure_count: int

class VisualizationCustomizationRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    chart_type: Optional[ChartType] = None

class ExportRequest(BaseModel):
    format: str  # e.g., 'png', 'pdf', etc.

class DataExportRequest(BaseModel):
    file_id: str
    export_format: str

class DataExportResponse(BaseModel):
    export_id: str
    download_url: str
    file_size: int
    created_at: datetime
    expires_at: datetime
    format: str

class TrendAnalysisRequest(BaseModel):
    file_id: str
    column_name: str
    time_column: str = 'date'  # Default to common time column
    prediction_periods: int = 5

class TrendAnalysisResponse(BaseModel):
    column_name: str
    trend_direction: str  # e.g., 'upward', 'downward'
    trend_strength: float
    seasonal_patterns: List[str]
    predictions: List[ChartDataPointResponse]
    confidence_intervals: List[Any]  # Could be more specific, e.g., List[Tuple[float, float]]
    key_insights: List[str]

class CorrelationAnalysisRequest(BaseModel):
    file_id: str
    columns: List[str]
    method: str = 'pearson'  # e.g., 'pearson', 'spearman'

class CorrelationAnalysisResponse(BaseModel):
    correlation_matrix: Dict[str, Dict[str, float]]
    strong_correlations: List[Dict[str, Any]]
    insights: List[AIInsightResponse]
    visualization_suggestions: List[SuggestedQueryResponse]

class HealthCheckResponse(BaseModel):
    status: str
    timestamp: datetime
    database_status: str
    file_system_status: str
    ai_service_status: str
    version: str
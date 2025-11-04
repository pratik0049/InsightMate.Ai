from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional, Union
from datetime import datetime
from enum import Enum

class ChartType(str, Enum):
    BAR = "bar"
    LINE = "line"
    PIE = "pie"
    AREA = "area"
    SCATTER = "scatter"
    HISTOGRAM = "histogram"

class MetricType(str, Enum):
    REVENUE = "revenue"
    GROWTH = "growth"
    CONVERSION = "conversion"
    RETENTION = "retention"
    COUNT = "count"
    AVERAGE = "average"
    SUM = "sum"
    PERCENTAGE = "percentage"

class DataSource(str, Enum):
    SALES = "sales"
    USERS = "users"
    MARKETING = "marketing"
    SUPPORT = "support"

class DateRange(str, Enum):
    LAST_7_DAYS = "last_7_days"
    LAST_30_DAYS = "last_30_days"
    LAST_90_DAYS = "last_90_days"
    LAST_YEAR = "last_year"
    CUSTOM = "custom"

class InsightType(str, Enum):
    TREND = "trend"
    ANOMALY = "anomaly"
    PREDICTION = "prediction"
    CORRELATION = "correlation"

class ImpactLevel(str, Enum):
    POSITIVE = "positive"
    NEGATIVE = "negative"
    NEUTRAL = "neutral"

class ChartDataPoint(BaseModel):
    name: str
    value: Union[int, float]
    category: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

class Visualization(BaseModel):
    id: str
    title: str
    description: str
    chart_type: ChartType
    data: List[ChartDataPoint]
    query: str
    created_at: datetime
    updated_at: datetime
    file_id: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

class FilterOptions(BaseModel):
    date_range: DateRange = DateRange.LAST_30_DAYS
    chart_types: List[ChartType] = [ChartType.BAR, ChartType.LINE]
    data_sources: List[DataSource] = [DataSource.SALES, DataSource.USERS]
    metrics: List[MetricType] = [MetricType.REVENUE, MetricType.GROWTH]
    custom_start_date: Optional[datetime] = None
    custom_end_date: Optional[datetime] = None

class DataSummary(BaseModel):
    total_records: int
    total_records_change: str
    total_records_trend: str
    data_sources_count: int
    data_sources_change: str
    last_updated: str
    last_updated_change: str
    query_success_rate: float
    query_success_change: str

class AIInsight(BaseModel):
    type: InsightType
    title: str
    description: str
    impact: ImpactLevel
    confidence: int = Field(ge=0, le=100)
    icon: str
    created_at: datetime
    field_analyzed: Optional[str] = None
    data_points: Optional[List[str]] = None

class QueryInterpretation(BaseModel):
    query: str
    understanding: str
    data_points: List[str]
    confidence: int = Field(ge=0, le=100)
    predicted_chart_type: ChartType
    suggested_metrics: List[str]

class DashboardAnalytics(BaseModel):
    total_queries: int
    successful_queries: int
    failed_queries: int
    average_response_time: float
    most_common_queries: List[str]
    chart_type_usage: Dict[ChartType, int]
    
class DataQualityMetrics(BaseModel):
    completeness_score: float
    accuracy_score: float 
    consistency_score: float
    timeliness_score: float
    overall_quality_score: float
    issues_found: List[str]
    recommendations: List[str]
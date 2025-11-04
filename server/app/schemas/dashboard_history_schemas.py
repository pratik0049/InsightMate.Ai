from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

class VisualizationData(BaseModel):
    id: str
    type: str
    title: str
    xField: Optional[str]
    yField: Optional[str]
    data: List[Dict[str, Any]]
    color: Optional[str]
    aggregate: Optional[str]
    filters: Optional[List[Dict[str, Any]]]

class LayoutItem(BaseModel):
    i: str
    x: int
    y: int
    w: int
    h: int
    minW: Optional[int]
    maxW: Optional[int]
    minH: Optional[int]
    maxH: Optional[int]

class SaveDashboardRequest(BaseModel):
    name: str
    file_id: str
    visuals: List[VisualizationData]
    layout: List[LayoutItem]
    timestamp: datetime

class SavedDashboard(BaseModel):
    id: str
    name: str
    file_id: str
    file_name: str
    visuals: List[VisualizationData]
    layout: List[LayoutItem]
    timestamp: datetime
    created_by: Optional[str]

class DeleteDashboardRequest(BaseModel):
    dashboard_id: str
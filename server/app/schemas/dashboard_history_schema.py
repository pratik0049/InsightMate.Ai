from pydantic import BaseModel, Field
from typing import List, Dict, Any
from datetime import datetime
from uuid import UUID, uuid4

class DashboardHistorySave(BaseModel):
    name: str = Field(..., description="Name of the saved dashboard")
    file_id: UUID = Field(..., description="ID of the associated file")
    visuals: List[Dict[str, Any]] = Field(..., description="List of visualization configurations")
    layout: List[Dict[str, Any]] = Field(..., description="Layout configuration for the visualizations")

class DashboardHistory(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    name: str
    file_id: UUID
    visuals: List[Dict[str, Any]]
    layout: List[Dict[str, Any]]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
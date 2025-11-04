from fastapi import APIRouter, HTTPException, Depends
from typing import List
import uuid
from ..schemas.dashboard_history_schemas import (
    SaveDashboardRequest,
    SavedDashboard,
    DeleteDashboardRequest
)
from ..database import dashboard_history_collection

router = APIRouter()

@router.post("/save", response_model=SavedDashboard)
async def save_dashboard(request: SaveDashboardRequest):
    try:
        # Generate unique ID for the dashboard
        dashboard_id = str(uuid.uuid4())
        
        # Create dashboard document
        dashboard = {
            "id": dashboard_id,
            "name": request.name,
            "file_id": request.file_id,
            "visuals": [visual.dict() for visual in request.visuals],
            "layout": [layout.dict() for layout in request.layout],
            "timestamp": request.timestamp,
            "created_by": "user"  # TODO: Add proper user authentication
        }
        
        # Save to database
        await dashboard_history_collection.insert_one(dashboard)
        
        # Return the saved dashboard
        return SavedDashboard(**dashboard)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/list", response_model=List[SavedDashboard])
async def list_dashboards():
    try:
        # Get all dashboards, sorted by timestamp descending
        dashboards = await dashboard_history_collection.find().sort("timestamp", -1).to_list(length=100)
        return [SavedDashboard(**dashboard) for dashboard in dashboards]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{dashboard_id}", response_model=SavedDashboard)
async def get_dashboard(dashboard_id: str):
    try:
        dashboard = await dashboard_history_collection.find_one({"id": dashboard_id})
        if not dashboard:
            raise HTTPException(status_code=404, detail="Dashboard not found")
        return SavedDashboard(**dashboard)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{dashboard_id}")
async def delete_dashboard(dashboard_id: str):
    try:
        result = await dashboard_history_collection.delete_one({"id": dashboard_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Dashboard not found")
        return {"message": "Dashboard deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
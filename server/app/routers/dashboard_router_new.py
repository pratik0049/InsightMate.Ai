from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, UploadFile, File
from typing import List, Optional, Dict, Any
import logging
from datetime import datetime
import uuid
import numpy as np
import os
import pandas as pd
from pathlib import Path

from app.services.dashboard_service import DashboardService
from app.schemas.dashboard_schemas import *
from app.models.dashboard_model import ChartType, FilterOptions
from app.schemas.visualization_summary import VisualizationSummaryRequest, VisualizationSummaryResponse
from app.utils.column_utils import detect_column_type

logger = logging.getLogger(__name__)

router = APIRouter()
dashboard_service = DashboardService()

# In-memory storage for uploaded files
file_registry: Dict[str, Dict[str, Any]] = {}

# Upload directory configuration
UPLOAD_DIR = Path("uploads/dashboard")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.get("/history/list")
async def get_dashboard_history():
    """Get saved dashboard history"""
    try:
        from app.database import dashboard_collection
        
        # Get all dashboard history sorted by created_at
        history = list(dashboard_collection.find().sort("created_at", -1))
        
        # Convert ObjectId to string for JSON serialization
        for item in history:
            if '_id' in item:
                item['_id'] = str(item['_id'])
                
        return history
        
    except Exception as e:
        logger.error(f"Error getting dashboard history: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to get dashboard history")

@router.post("/history/save")
async def save_dashboard(request: dict):
    """Save a dashboard configuration"""
    try:
        from app.database import dashboard_collection
        
        # Add timestamps
        request["created_at"] = datetime.utcnow()
        request["updated_at"] = datetime.utcnow()
        
        # Save to database
        result = dashboard_collection.insert_one(request)
        
        # Return saved document
        saved_doc = dashboard_collection.find_one({"_id": result.inserted_id})
        saved_doc["_id"] = str(saved_doc["_id"])
        
        return saved_doc
        
    except Exception as e:
        logger.error(f"Error saving dashboard: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to save dashboard")

@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file for dashboard visualization"""
    try:
        # Generate unique file ID
        file_id = str(uuid.uuid4())
        file_path = UPLOAD_DIR / f"{file_id}_{file.filename}"
        
        # Read file content
        content = await file.read()
        
        # Save file
        with open(file_path, "wb") as f:
            f.write(content)
            
        # Read file into pandas DataFrame
        try:
            if file.filename.lower().endswith('.csv'):
                df = pd.read_csv(file_path)
            elif file.filename.lower().endswith(('.xls', '.xlsx')):
                df = pd.read_excel(file_path)
            else:
                raise ValueError("Unsupported file type. Please upload CSV or Excel files only.")
            
            # Store file info in registry
            file_registry[file_id] = {
                "path": str(file_path),
                "filename": file.filename,
                "columns": df.columns.tolist(),
                "df": df,
                "row_count": len(df),
                "column_count": len(df.columns)
            }
            
            # Get column types
            column_types = {col: detect_column_type(df[col]) for col in df.columns}
            
            return {
                "file_id": file_id,
                "filename": file.filename,
                "columns": [{"name": col, "type": col_type} for col, col_type in column_types.items()],
                "row_count": len(df),
                "column_count": len(df.columns)
            }
            
        except Exception as e:
            # Clean up file if DataFrame creation fails
            if file_path.exists():
                os.remove(file_path)
            raise HTTPException(status_code=400, detail=f"Error processing file: {str(e)}")
            
    except Exception as e:
        logger.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")

@router.post("/visualize")
async def create_visualization(request: dict):
    """Create a visualization from file data"""
    try:
        logger.info(f"Creating visualization request: {request}")
        
        # Validate required fields
        if 'file_id' not in request:
            raise HTTPException(status_code=400, detail="file_id is required")
        
        # Get DataFrame
        file_id = request['file_id']
        file_info = file_registry.get(file_id)
        if not file_info:
            raise HTTPException(status_code=404, detail="File not found")
        
        df = file_info["df"]
        if df.empty:
            raise HTTPException(status_code=400, detail="Dataset is empty")
        
        # Extract visualization parameters
        visual_type = request.get('visualType', 'bar')
        x_field = request.get('xField')
        y_field = request.get('yField')
        aggregate = request.get('aggregate', 'sum')
        sort_order = request.get('sort', 'desc')
        title = request.get('title', 'New Visualization')
        
        logger.info(f"Processing visualization: type={visual_type}, x={x_field}, y={y_field}, agg={aggregate}")
        logger.info(f"Available columns: {df.columns.tolist()}")
        
        # Validate fields exist in DataFrame
        if x_field and x_field not in df.columns:
            raise HTTPException(status_code=400, detail=f"X-axis field '{x_field}' not found")
        if y_field and y_field not in df.columns:
            raise HTTPException(status_code=400, detail=f"Y-axis field '{y_field}' not found")
            
        # Validate field requirements for each chart type
        if visual_type == 'card' and not y_field:
            raise HTTPException(status_code=400, detail="Card visualization requires a Y-axis field")
            
        if visual_type in ['bar', 'line', 'area', 'pie'] and not x_field:
            raise HTTPException(status_code=400, detail=f"{visual_type} chart requires an X-axis field")
            
        if visual_type == 'scatter' and (not x_field or not y_field):
            raise HTTPException(status_code=400, detail="Scatter plot requires both X and Y axis fields")
            
        # Convert numeric fields if needed
        if y_field:
            try:
                df[y_field] = pd.to_numeric(df[y_field], errors='coerce')
            except Exception as e:
                logger.warning(f"Could not convert {y_field} to numeric: {str(e)}")
        
        # Handle date fields
        if x_field and df[x_field].dtype in ['datetime64[ns]', 'datetime64']:
            df[x_field] = df[x_field].dt.strftime('%Y-%m-%d')

        # Process data for visualization
        data = []
        try:
            # Card visualization
            if visual_type == 'card':
                if aggregate == 'count':
                    value = len(df)
                elif aggregate == 'sum':
                    value = float(df[y_field].sum())
                elif aggregate == 'avg':
                    value = float(df[y_field].mean())
                elif aggregate == 'min':
                    value = float(df[y_field].min())
                elif aggregate == 'max':
                    value = float(df[y_field].max())
                else:
                    value = float(df[y_field].sum())
                
                # Handle invalid values
                if pd.isna(value) or np.isinf(value):
                    value = 0
                    logger.warning(f"Invalid value for {y_field}, using 0")
                
                data = [{
                    "name": y_field,
                    "value": value,
                    "formatted_value": f"{value:,.2f}"
                }]
                
            # Bar, Line, Area charts
            elif visual_type in ['bar', 'line', 'area']:
                if y_field:
                    # Apply aggregation
                    if aggregate == 'count':
                        agg_data = df.groupby(x_field).size()
                    elif aggregate == 'sum':
                        agg_data = df.groupby(x_field)[y_field].sum()
                    elif aggregate == 'avg':
                        agg_data = df.groupby(x_field)[y_field].mean()
                    elif aggregate == 'min':
                        agg_data = df.groupby(x_field)[y_field].min()
                    elif aggregate == 'max':
                        agg_data = df.groupby(x_field)[y_field].max()
                    else:
                        agg_data = df.groupby(x_field)[y_field].sum()
                    
                    # Sort if requested
                    if sort_order:
                        agg_data = agg_data.sort_values(ascending=(sort_order == 'asc'))
                    
                    # Convert to list of dicts
                    data = [
                        {
                            "name": str(name),
                            "value": float(value) if pd.notna(value) else 0,
                            "formatted_value": f"{float(value):,.2f}" if pd.notna(value) else "0"
                        }
                        for name, value in agg_data.items()
                    ]
                else:
                    # Simple value counts for single field
                    counts = df[x_field].value_counts()
                    if sort_order:
                        counts = counts.sort_values(ascending=(sort_order == 'asc'))
                    
                    data = [
                        {
                            "name": str(name),
                            "value": float(count),
                            "formatted_value": f"{float(count):,.0f}"
                        }
                        for name, count in counts.items()
                    ]
                    
            # Pie chart
            elif visual_type == 'pie':
                if y_field:
                    pie_data = df.groupby(x_field)[y_field].agg(aggregate)
                else:
                    pie_data = df[x_field].value_counts()
                
                # Sort if requested
                if sort_order:
                    pie_data = pie_data.sort_values(ascending=(sort_order == 'asc'))
                
                total = pie_data.sum()
                data = [
                    {
                        "name": str(name),
                        "value": float(value),
                        "formatted_value": f"{(float(value)/total)*100:.1f}%"
                    }
                    for name, value in pie_data.items()
                ]
                
            # Scatter plot
            elif visual_type == 'scatter':
                data = [
                    {
                        "name": f"Point {i+1}",
                        "x": float(row[x_field]) if pd.notna(row[x_field]) else 0,
                        "y": float(row[y_field]) if pd.notna(row[y_field]) else 0
                    }
                    for i, row in df.iterrows()
                ]
                
            else:
                raise HTTPException(status_code=400, detail=f"Unsupported visualization type: {visual_type}")
                
        except Exception as e:
            logger.error(f"Error processing data: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Error processing data: {str(e)}")
            
        # Create visualization document
        viz_doc = {
            "id": str(uuid.uuid4()),
            "file_id": file_id,
            "title": title,
            "description": request.get('description', ''),
            "chart_type": visual_type,
            "config": {
                "x_field": x_field,
                "y_field": y_field,
                "aggregate": aggregate,
                "sort": sort_order
            },
            "data": data,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        # Save to database
        from app.database import dashboard_collection
        dashboard_collection.insert_one(viz_doc)
        
        # Return visualization data
        return viz_doc
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating visualization: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create visualization: {str(e)}")

@router.get("/file/{file_id}/columns")
async def get_file_columns(file_id: str):
    """Get column information for a file"""
    try:
        if file_id not in file_registry:
            raise HTTPException(status_code=404, detail="File not found")
            
        df = file_registry[file_id]["df"]
        
        # Detect column types
        columns = []
        for col in df.columns:
            col_type = detect_column_type(df[col])
            columns.append({
                "name": col,
                "type": col_type,
                "unique_count": df[col].nunique(),
                "missing_count": df[col].isna().sum()
            })
            
        return {"columns": columns}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting file columns: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get columns: {str(e)}")

@router.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """Health check endpoint for dashboard service"""
    try:
        # Test database connection
        from app.database import dashboard_collection
        dashboard_collection.find_one({})
        
        return HealthCheckResponse(
            status="healthy",
            timestamp=datetime.utcnow(),
            database_status="connected",
            file_system_status="accessible",
            ai_service_status="available",
            version="1.0.0"
        )
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return HealthCheckResponse(
            status="unhealthy",
            timestamp=datetime.utcnow(),
            database_status="disconnected" if "database" in str(e).lower() else "unknown",
            file_system_status="unknown",
            ai_service_status="unknown",
            version="1.0.0"
        )
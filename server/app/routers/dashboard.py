from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import pandas as pd
import uuid
import os

router = APIRouter()

UPLOAD_DIR = "uploads/dashboard/"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

# In-memory file registry for demo
file_registry = {}

@router.post("/upload")
async def upload_dashboard_file(file: UploadFile = File(...)):
    file_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{file_id}_{file.filename}")
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)
    try:
        if file.filename.endswith(".csv"):
            df = pd.read_csv(file_path)
        elif file.filename.endswith((".xls", ".xlsx")):
            df = pd.read_excel(file_path)
        else:
            raise ValueError("Unsupported file type")
        file_registry[file_id] = {"path": file_path, "columns": df.columns.tolist(), "df": df}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"file_id": file_id}

@router.get("/file/{file_id}/columns")
def get_file_columns(file_id: str):
    if file_id not in file_registry:
        raise HTTPException(status_code=404, detail="File not found")
    df = file_registry[file_id]["df"]
    columns = []
    for col in df.columns:
        # Get column data type
        dtype = str(df[col].dtype)
        
        # Determine column type
        if dtype.startswith(('int', 'float')):
            col_type = 'numeric'
        elif dtype.startswith('datetime') or df[col].dtype == 'object' and pd.to_datetime(df[col], errors='coerce').notna().any():
            col_type = 'datetime'
        elif df[col].nunique() / len(df) < 0.05:  # If less than 5% unique values, likely categorical
            col_type = 'categorical'
        elif dtype == 'bool':
            col_type = 'boolean'
        elif dtype == 'object' or dtype == 'category':
            # Check if mostly text
            sample = df[col].dropna().head(100)
            if sample.empty:
                col_type = 'categorical'
            elif all(isinstance(x, str) and len(x.split()) > 3 for x in sample):
                col_type = 'text'
            else:
                col_type = 'categorical'
        else:
            col_type = 'categorical'
            
        # Get additional metadata
        metadata = {
            "unique_values": int(df[col].nunique()),
            "null_count": int(df[col].isnull().sum()),
            "sample_values": df[col].dropna().unique()[:5].tolist()
        }
            
        columns.append({
            "name": col,
            "type": col_type,
            "dtype": dtype,
            "metadata": metadata
        })
        
    return {"columns": columns}

from pydantic import BaseModel

class VisualizationRequest(BaseModel):
    file_id: str
    visualType: str
    xField: str | None = None
    yField: str | None = None
    title: str
    aggregate: str | None = None
    sort: str | None = None
    color: str | None = None

@router.post("/visualize")
def visualize(request: VisualizationRequest):
    if request.file_id not in file_registry:
        raise HTTPException(status_code=404, detail="File not found")
    
    df = file_registry[request.file_id]["df"]
    
    if request.aggregate and request.visualType != "card":
        if request.aggregate == "count":
            df = df.groupby(request.xField).size().reset_index(name=request.yField)
        elif request.aggregate == "sum":
            df = df.groupby(request.xField)[request.yField].sum().reset_index()
        elif request.aggregate == "avg":
            df = df.groupby(request.xField)[request.yField].mean().reset_index()
        elif request.aggregate == "min":
            df = df.groupby(request.xField)[request.yField].min().reset_index()
        elif request.aggregate == "max":
            df = df.groupby(request.xField)[request.yField].max().reset_index()
    
    # Format data for frontend charts: [{name: xValue, value: yValue}, ...]
    data = [
        {"name": str(row[request.xField]), "value": float(row[request.yField])} 
        for _, row in df[[request.xField, request.yField]].iterrows()
    ]
    
    # Sort data if requested
    if request.sort:
        data.sort(key=lambda x: x["value"], reverse=(request.sort == "desc"))
    
    return {"data": data}

@router.post("/summary")
def summary(file_id: str, visuals: list):
    if file_id not in file_registry:
        raise HTTPException(status_code=404, detail="File not found")
    # Simple demo: return a static summary
    return {"summary": "This is a demo summary based on your visualizations."}

# Optional: bson comes with pymongo; guard import so API can start without MongoDB
try:
    from bson import ObjectId  # type: ignore
except Exception:
    class ObjectId(str):  # minimal fallback to avoid import-time crashes
        def __new__(cls, value):
            return str.__new__(cls, value)
from fastapi import APIRouter, UploadFile, File, HTTPException, Response
from fastapi.responses import FileResponse
# from app.services.file_service import (
#     save_file_metadata, 
#     save_uploaded_file, 
#     analyze_file,
#     clean_file
# )
from app.models.file_model import FileMetadata, CleaningSuggestion
from app.schemas.file_schema import FileUploadResponse
from datetime import datetime
import os
from pathlib import Path
from app.database import files_collection
import logging
import pandas as pd  # Add this import for data endpoints
import uuid
import json
from app.config import Config
from app.services.data_cleaning import clean_dataframe, quick_profile

# Setup logging
logger = logging.getLogger(__name__)

router = APIRouter()

# Local manifest-based storage so this API works without MongoDB
Config.ensure_upload_dir()
FILES_DIR = Config.UPLOAD_DIR / "files"
FILES_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_PATH = Config.UPLOAD_DIR / "files_manifest.json"


def _load_manifest() -> dict:
    if MANIFEST_PATH.exists():
        try:
            return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def _save_manifest(data: dict):
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _manifest_get(file_id: str):
    return _load_manifest().get(file_id)


def _manifest_put(file_id: str, record: dict):
    data = _load_manifest()
    data[file_id] = record
    _save_manifest(data)


def _save_uploaded_file(file: UploadFile, dest_name: str) -> Path:
    dest = FILES_DIR / dest_name
    dest.parent.mkdir(parents=True, exist_ok=True)
    with open(dest, "wb") as fh:
        fh.write(file.file.read())
    return dest


def _read_csv_with_fallback(path: Path):
    encodings = ["utf-8", "latin-1", "cp1252"]
    last_err = None
    for enc in encodings:
        try:
            return pd.read_csv(path, encoding=enc)
        except Exception as e:
            last_err = e
            continue
    # As a last resort, try with errors replaced
    try:
        return pd.read_csv(path, encoding="utf-8", on_bad_lines='skip')
    except Exception:
        raise last_err


def _read_dataframe(path: Path):
    if str(path).lower().endswith((".xlsx", ".xls")):
        try:
            return pd.read_excel(path, engine="openpyxl")
        except Exception:
            # fallback without specifying engine
            return pd.read_excel(path)
    else:
        return _read_csv_with_fallback(path)

@router.post("/upload/")
async def upload_file(file: UploadFile = File(...)):
    """Upload and analyze a file for data cleaning suggestions"""
    
    # Validate file type
    if not file.filename.lower().endswith((".csv", ".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Only CSV and Excel files are allowed.")
    
    # Note: Starlette's UploadFile doesn't provide a reliable .size attribute.
    # We'll save first, then enforce size limit using os.path.getsize.

    file_path = None
    try:
        # Save file to disk under manifest control
        file_id = str(uuid.uuid4())
        safe_name = f"{file_id}_{os.path.basename(file.filename)}"
        file_path = _save_uploaded_file(file, safe_name)
        logger.info(f"File saved to: {file_path}")

        # Enforce 50MB limit after saving
        actual_size = os.path.getsize(file_path)
        if actual_size > 50 * 1024 * 1024:
            try:
                os.remove(file_path)
            except Exception:
                pass
            raise HTTPException(status_code=400, detail="File size must be less than 50MB.")

        # Load into pandas for a quick profile
        df = _read_dataframe(file_path)

        profile = quick_profile(df)
        # Build simple deterministic suggestions
        suggestions = []
        for col, miss in profile.get("missing_counts", {}).items():
            if miss > 0:
                suggestions.append({
                    "field": col,
                    "issue": f"Column '{col}' has {miss} missing values",
                    "suggestion": "Impute missing values (numeric: mean/median; categorical: mode/Unknown)"
                })
        if profile.get("duplicate_count", 0) > 0:
            suggestions.append({
                "field": "entire_dataset",
                "issue": f"Found {profile['duplicate_count']} duplicate rows",
                "suggestion": "Drop duplicate rows (keep first)"
            })

        record = {
            "_id": file_id,
            "filename": file.filename,
            "file_path": str(file_path),
            "size": actual_size,
            "upload_date": datetime.utcnow().isoformat(),
            "rows": profile.get("rows"),
            "columns": profile.get("columns"),
            "cleaning_suggestions": suggestions,
            "cleaned_file_path": None,
        }
        _manifest_put(file_id, record)

        return FileUploadResponse(
            id=file_id,
            filename=file.filename,
            file_path=str(file_path),
            size=record["size"],
            upload_date=record["upload_date"],
            message="File uploaded and analyzed successfully. Ready for cleaning.",
            cleaning_suggestions=[CleaningSuggestion(**s) for s in suggestions]
        )
    
    except Exception as e:
        logger.error(f"Error uploading file: {str(e)}")
        # Clean up file if it was created
        if file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
                logger.info(f"Cleaned up file: {file_path}")
            except Exception as cleanup_error:
                logger.error(f"Failed to clean up file {file_path}: {str(cleanup_error)}")
        
        # Return more specific error messages
        if "Gemini" in str(e) or "Google AI" in str(e):
            raise HTTPException(
                status_code=500, 
                detail="AI analysis service is currently unavailable. Please try again later."
            )
        elif "MongoDB" in str(e) or "database" in str(e).lower():
            raise HTTPException(
                status_code=500, 
                detail="Database error occurred. Please try again."
            )
        else:
            raise HTTPException(status_code=500, detail=f"Error uploading file: {str(e)}")


@router.get("/data/{file_id}")
async def get_file_data(file_id: str, limit: int = 50, skip: int = 0):
    """Get preview data from a file for UI display"""
    
    # manifest-based lookup
    file_doc = _manifest_get(file_id)
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found.")
    file_path = Path(file_doc["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk.")
    
    try:
        # Read the file
        df = _read_dataframe(file_path)
        
        # Paginate rows for preview (skip + limit)
        total_rows = len(df)
        start = max(0, int(skip))
        end = max(0, int(skip) + int(limit))
        preview_df = df.iloc[start:end]
        
        # Convert to JSON-serializable format
        preview_data = []
        for _, row in preview_df.iterrows():
            row_dict = {}
            for col, value in row.items():
                # Handle different data types
                if pd.isna(value):
                    row_dict[col] = None
                elif isinstance(value, (pd.Timestamp, datetime)):
                    row_dict[col] = value.isoformat() if pd.notna(value) else None
                elif isinstance(value, (int, float)):
                    row_dict[col] = float(value) if pd.notna(value) else None
                else:
                    row_dict[col] = str(value) if pd.notna(value) else None
            preview_data.append(row_dict)
        
        result = {
            "data": preview_data,
            "total_rows": total_rows,
            "columns": list(df.columns),
            "data_types": {col: str(dtype) for col, dtype in df.dtypes.items()},
            "preview_rows": len(preview_data),
            "skip": start,
            "limit": int(limit)
        }
        return result
    
    except Exception as e:
        logger.error(f"Error reading file data for preview: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reading file: {str(e)}")


@router.get("/cleaned-data/{file_id}")
async def get_cleaned_file_data(file_id: str, limit: int = 50, skip: int = 0):
    """Get preview data from a cleaned file"""
    
    file_doc = _manifest_get(file_id)
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found.")
    cleaned_file_path = file_doc.get("cleaned_file_path")
    if not cleaned_file_path:
        raise HTTPException(status_code=404, detail="No cleaned file available. Please clean the file first.")
    
    cleaned_path = Path(cleaned_file_path)
    if not cleaned_path.exists():
        raise HTTPException(status_code=404, detail="Cleaned file not found on disk.")
    
    try:
        # Read the cleaned file
        df = _read_dataframe(cleaned_path)
        
        # Paginate rows for preview
        total_rows = len(df)
        start = max(0, int(skip))
        end = max(0, int(skip) + int(limit))
        preview_df = df.iloc[start:end]
        
        # Convert to JSON-serializable format
        preview_data = []
        for _, row in preview_df.iterrows():
            row_dict = {}
            for col, value in row.items():
                if pd.isna(value):
                    row_dict[col] = None
                elif isinstance(value, (pd.Timestamp, datetime)):
                    row_dict[col] = value.isoformat() if pd.notna(value) else None
                elif isinstance(value, (int, float)):
                    row_dict[col] = float(value) if pd.notna(value) else None
                else:
                    row_dict[col] = str(value) if pd.notna(value) else None
            preview_data.append(row_dict)
        
        result = {
            "data": preview_data,
            "total_rows": total_rows,
            "columns": list(df.columns),
            "data_types": {col: str(dtype) for col, dtype in df.dtypes.items()},
            "preview_rows": len(preview_data),
            "cleaned_file_path": str(cleaned_path),
            "skip": start,
            "limit": int(limit)
        }
        return result
    
    except Exception as e:
        logger.error(f"Error reading cleaned file data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reading cleaned file: {str(e)}")


@router.get("/profile/{file_id}")
async def get_file_profile(file_id: str):
    """Return EDA profile (rows, columns, dtypes, missing, duplicates) for the raw file"""

    file_doc = _manifest_get(file_id)
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found.")

    file_path = Path(file_doc["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk.")

    try:
        df = _read_dataframe(file_path)
        profile = quick_profile(df)
        return profile
    except Exception as e:
        logger.error(f"Error profiling file {file_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error profiling file: {str(e)}")


@router.post("/clean/{file_id}")
async def clean_file_endpoint(file_id: str):
    """Clean a file based on its stored cleaning suggestions"""
    
    # manifest-based lookup
    file_doc = _manifest_get(file_id)
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found.")

    file_path = Path(file_doc["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Original file not found on disk.")

    # Get cleaning suggestions (optional)
    cleaning_suggestions = file_doc.get("cleaning_suggestions", [])

    try:
        logger.info(f"Starting file cleaning for file ID: {file_id}")
        logger.info(f"Applying {len(cleaning_suggestions)} cleaning suggestions (deterministic pipeline)")

        out_dir = Config.UPLOAD_DIR / "cleaned"
        out_dir.mkdir(parents=True, exist_ok=True)
        dest = out_dir / f"cleaned_{file_id}.csv"

        # Load df and run cleaning pipeline (robust reader)
        df = _read_dataframe(file_path)

        result = clean_dataframe(df, persist_path=dest)
        cleaned_file_path = result.get("cleaned_path")

        # Update manifest
        updated = {**file_doc, "cleaned_file_path": cleaned_file_path, "cleaning_completed_date": datetime.utcnow().isoformat()}
        _manifest_put(file_id, updated)

        return {
            "message": "File cleaned successfully.",
            "cleaned_file_path": cleaned_file_path,
            "original_file": str(file_path),
            "cleaning_suggestions_applied": len(cleaning_suggestions),
            "actions": result.get("actions", []),
            "profile": result.get("profile"),
            "profile_before": result.get("profile_before")
        }

    except Exception as e:
        logger.error(f"Error cleaning file {file_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error cleaning file: {str(e)}")
    
@router.post("/debug-clean/{file_id}")
async def debug_clean_file(file_id: str):
    """Debug what cleaning suggestions look like and why they might fail"""
    try:
        file_doc = _manifest_get(file_id)
        if not file_doc:
            raise HTTPException(status_code=404, detail="File not found.")

        file_path = Path(file_doc["file_path"])
        cleaning_suggestions = file_doc.get("cleaning_suggestions", [])
        
        if str(file_path).endswith(('.xlsx', '.xls')):
            df = pd.read_excel(file_path)
        else:
            df = pd.read_csv(file_path)
        
        debug_info = {
            "file_info": {
                "shape": df.shape,
                "columns": list(df.columns),
                "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
            },
            "cleaning_suggestions": cleaning_suggestions,
            "suggestion_analysis": []
        }
        
        for i, suggestion in enumerate(cleaning_suggestions):
            field = suggestion.get('field', '')
            analysis = {
                "index": i,
                "field": field,
                "issue": suggestion.get('issue', ''),
                "suggestion": suggestion.get('suggestion', ''),
                "priority": suggestion.get('priority', ''),
                "field_exists": field in df.columns or field == "entire_dataset",
                "field_type": str(df[field].dtype) if field in df.columns else "N/A"
            }
            
            if field in df.columns:
                analysis["field_stats"] = {
                    "null_count": int(df[field].isnull().sum()),
                    "unique_count": int(df[field].nunique()),
                    "sample_values": df[field].dropna().head(3).tolist()
                }
            
            debug_info["suggestion_analysis"].append(analysis)
        
        return debug_info
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Debug failed: {str(e)}")


@router.get("/download/{file_path:path}")
async def download_file(file_path: str):
    """Download a cleaned file"""
    
    try:
        # Decode and validate file path
        decoded_path = Path(file_path)
        
        # Security check - ensure file is in allowed directories
        allowed_dirs = [
            Path("uploads"),
            Path("cleaned"),
            Path("/tmp/uploads"),
            Path("/tmp/cleaned")
        ]
        
        if not any(str(decoded_path).startswith(str(allowed_dir)) for allowed_dir in allowed_dirs):
            raise HTTPException(status_code=403, detail="Access denied to this file path.")
        
        if not decoded_path.exists():
            raise HTTPException(status_code=404, detail="File not found.")
        
        # Return the file
        return FileResponse(
            path=str(decoded_path),
            filename=decoded_path.name,
            media_type='application/octet-stream'
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error downloading file {file_path}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error downloading file: {str(e)}")


@router.get("/files/")
async def list_files(limit: int = 10, skip: int = 0):
    """List uploaded files with pagination"""
    
    try:
        files = list(files_collection.find({}).sort("upload_date", -1).skip(skip).limit(limit))
        
        # Convert ObjectId to string for JSON serialization
        for file_doc in files:
            file_doc["_id"] = str(file_doc["_id"])
        
        return {
            "files": files,
            "total": files_collection.count_documents({}),
            "skip": skip,
            "limit": limit
        }
    
    except Exception as e:
        logger.error(f"Error listing files: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error listing files: {str(e)}")


@router.get("/files/{file_id}")
async def get_file_info(file_id: str):
    """Get detailed information about a specific file"""
    
    try:
        object_id = ObjectId(file_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file ID format.")
    
    file_doc = files_collection.find_one({"_id": object_id})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found.")
    
    # Convert ObjectId to string
    file_doc["_id"] = str(file_doc["_id"])
    
    return file_doc


@router.delete("/files/{file_id}")
async def delete_file(file_id: str):
    """Delete a file and its associated data"""
    
    try:
        object_id = ObjectId(file_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file ID format.")
    
    file_doc = files_collection.find_one({"_id": object_id})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found.")
    
    try:
        # Delete original file
        original_path = Path(file_doc["file_path"])
        if original_path.exists():
            original_path.unlink()
            logger.info(f"Deleted original file: {original_path}")
        
        # Delete cleaned file if it exists
        cleaned_path_str = file_doc.get("cleaned_file_path")
        if cleaned_path_str:
            cleaned_path = Path(cleaned_path_str)
            if cleaned_path.exists():
                cleaned_path.unlink()
                logger.info(f"Deleted cleaned file: {cleaned_path}")
        
        # Delete from database
        files_collection.delete_one({"_id": object_id})
        logger.info(f"Deleted file record from database: {file_id}")
        
        return {"message": "File deleted successfully."}
    
    except Exception as e:
        logger.error(f"Error deleting file {file_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error deleting file: {str(e)}")


# Health check endpoint
@router.get("/health")
async def health_check():
    """Health check endpoint for the file service"""
    
    try:
        # Test database connection
        files_collection.find_one({})
        
        return {
            "status": "healthy",
            "service": "file_service",
            "timestamp": datetime.utcnow().isoformat()
        }
    
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        raise HTTPException(status_code=503, detail="Service unavailable")


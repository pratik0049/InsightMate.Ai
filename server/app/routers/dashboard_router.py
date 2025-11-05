from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import List, Optional, Dict, Any
import logging
from datetime import datetime, timedelta
import uuid
import numpy as np
import os
import pandas as pd
from pathlib import Path
import json

from app.services.dashboard_service import DashboardService
from app.services.summary_service import SummaryService
from app.config import Config
# Optional: google-generativeai
try:
    import google.generativeai as genai  # type: ignore
except Exception:
    genai = None  # type: ignore
from app.schemas.dashboard_schemas import *
from app.models.dashboard_model import ChartType, FilterOptions
from app.schemas.visualization_summary import VisualizationSummaryRequest, VisualizationSummaryResponse
from app.utils.column_utils import detect_column_type, get_recommended_visualizations

logger = logging.getLogger(__name__)

router = APIRouter()
dashboard_service = DashboardService()
summary_service = SummaryService()
if getattr(Config, "GOOGLE_API_KEY", None) and genai is not None:
    try:
        genai.configure(api_key=Config.GOOGLE_API_KEY)
    except Exception as _:
        pass

# In-memory storage
file_registry: Dict[str, Dict[str, Any]] = {}
saved_dashboards: Dict[str, Dict[str, Any]] = {}
visualizations_cache: Dict[str, Dict[str, Any]] = {}

UPLOAD_DIR = Path("uploads/dashboard")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Persistence paths
SAVED_DASHBOARDS_FILE = UPLOAD_DIR / "saved_dashboards.json"
FILE_MANIFEST_FILE = UPLOAD_DIR / "file_manifest.json"

def _load_saved_dashboards_from_disk() -> None:
    """Load saved dashboards from disk into memory on startup."""
    global saved_dashboards
    try:
        if SAVED_DASHBOARDS_FILE.exists():
            with open(SAVED_DASHBOARDS_FILE, "r", encoding="utf-8") as f:
                items = json.load(f)
                if isinstance(items, list):
                    saved_dashboards = {item.get("id", str(uuid.uuid4())): item for item in items}
                    # Ensure IDs exist for all
                    for k, v in list(saved_dashboards.items()):
                        if not v.get("id"):
                            v["id"] = k
                elif isinstance(items, dict):
                    saved_dashboards = items
                logger.info(f"Loaded {len(saved_dashboards)} saved dashboards from disk")
    except Exception as e:
        logger.error(f"Failed to load saved dashboards: {e}")

def _persist_saved_dashboards_to_disk() -> None:
    """Persist in-memory saved dashboards to disk."""
    try:
        with open(SAVED_DASHBOARDS_FILE, "w", encoding="utf-8") as f:
            json.dump(list(saved_dashboards.values()), f, ensure_ascii=False, indent=2)
    except Exception as e:
        logger.error(f"Failed to persist saved dashboards: {e}")

# Load persisted dashboards on module import
_load_saved_dashboards_from_disk()

# ----- File manifest persistence -----
def _load_file_manifest() -> Dict[str, Dict[str, Any]]:
    try:
        if FILE_MANIFEST_FILE.exists():
            with open(FILE_MANIFEST_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    return data
    except Exception as e:
        logger.error(f"Failed to load file manifest: {e}")
    return {}

def _persist_file_manifest(manifest: Dict[str, Dict[str, Any]]) -> None:
    try:
        with open(FILE_MANIFEST_FILE, "w", encoding="utf-8") as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)
    except Exception as e:
        logger.error(f"Failed to persist file manifest: {e}")

_file_manifest: Dict[str, Dict[str, Any]] = _load_file_manifest()

def _register_file(file_id: str, file_path: Path, df: pd.DataFrame, filename: str) -> None:
    file_registry[file_id] = {
        "path": str(file_path),
        "filename": filename,
        "columns": df.columns.tolist(),
        "df": df,
        "row_count": len(df),
        "column_count": len(df.columns),
    }

def _ensure_file_loaded(file_id: str) -> bool:
    """Ensure a given file_id is available in memory. If not, try reload from manifest."""
    if file_id in file_registry:
        return True
    meta = _file_manifest.get(file_id)
    # Fallback: if meta missing, try to locate file by pattern in upload dir
    if not meta:
        try:
            candidate = next(UPLOAD_DIR.glob(f"{file_id}_*"), None)
            if candidate and candidate.exists():
                # Infer filename and path
                inferred = {
                    "path": str(candidate),
                    "filename": candidate.name.split("_", 1)[1] if "_" in candidate.name else candidate.name
                }
                meta = inferred
                # Add to manifest for future loads
                _file_manifest[file_id] = inferred
                _persist_file_manifest(_file_manifest)
        except Exception as e:
            logger.error(f"Fallback search failed for file_id {file_id}: {e}")
            meta = None
    if not meta:
        return False
    try:
        p = Path(meta.get("path", ""))
        if not p.exists():
            return False
        if str(p).lower().endswith(".csv"):
            df = pd.read_csv(p)
        elif str(p).lower().endswith((".xls", ".xlsx")):
            df = pd.read_excel(p)
        else:
            return False
        _register_file(file_id, p, df, meta.get("filename") or p.name)
        return True
    except Exception as e:
        logger.error(f"Failed to reload file {file_id} from disk: {e}")
        return False


# ------------------------------
# Import cleaned/raw file from data-cleaning service manifest
# ------------------------------
FILES_MANIFEST_PATH = Config.UPLOAD_DIR / "files_manifest.json"

def _load_cleaner_manifest() -> Dict[str, Any]:
    try:
        if FILES_MANIFEST_PATH.exists():
            with open(FILES_MANIFEST_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    return data
    except Exception as e:
        logger.error(f"Failed to read cleaner manifest: {e}")
    return {}

def _get_cleaner_record(src_file_id: str) -> Optional[Dict[str, Any]]:
    data = _load_cleaner_manifest()
    return data.get(src_file_id)

@router.post("/import")
async def import_from_cleaner(payload: Dict[str, Any]):
    """Register a dataset from the data-cleaning flow into the dashboard without re-uploading bytes.

    Request body:
      { "file_id": "<cleaner_file_id>", "source": "cleaned" | "raw" }

    Returns the new dashboard file_id and basic metadata.
    """
    try:
        src_id = str(payload.get("file_id") or "").strip()
        source = str(payload.get("source") or "cleaned").lower()
        if not src_id:
            raise HTTPException(status_code=400, detail="file_id is required")
        if source not in ("cleaned", "raw"):
            source = "cleaned"

        rec = _get_cleaner_record(src_id)
        if not rec:
            raise HTTPException(status_code=404, detail="Source file not found in cleaner manifest")

        # Idempotency: if we've already imported this source (same src_id + kind), reuse it
        try:
            for existing_id, meta in list(_file_manifest.items()):
                try:
                    src_meta = meta.get("source") or {}
                    if (
                        isinstance(src_meta, dict)
                        and src_meta.get("origin") == "cleaner"
                        and str(src_meta.get("file_id")) == src_id
                        and str(src_meta.get("kind")) == source
                    ):
                        # Verify file still exists on disk
                        p = Path(meta.get("path", ""))
                        if p.exists():
                            # Ensure loaded in-memory for fast follow-up calls
                            if existing_id not in file_registry:
                                try:
                                    if str(p).lower().endswith(".csv"):
                                        df = pd.read_csv(p)
                                    elif str(p).lower().endswith((".xls", ".xlsx")):
                                        df = pd.read_excel(p)
                                    else:
                                        df = None
                                    if df is not None:
                                        _register_file(existing_id, p, df, meta.get("filename") or p.name)
                                except Exception:
                                    pass
                            return {
                                "file_id": existing_id,
                                "filename": meta.get("filename") or p.name,
                                "row_count": int(meta.get("row_count") or (file_registry.get(existing_id, {}).get("row_count") or 0)),
                                "column_count": int(meta.get("column_count") or (file_registry.get(existing_id, {}).get("column_count") or 0)),
                                "source": source,
                            }
                except Exception:
                    continue
        except Exception:
            # Non-fatal; proceed to import fresh copy if any errors occur during idempotency check
            pass

        # Determine source path
        cleaned_path = rec.get("cleaned_file_path")
        raw_path = rec.get("file_path")
        src_path_str = cleaned_path if source == "cleaned" and cleaned_path else raw_path
        if not src_path_str:
            raise HTTPException(status_code=404, detail="Requested dataset not available (no cleaned file yet)")

        src_path = Path(src_path_str)
        if not src_path.exists():
            raise HTTPException(status_code=404, detail="Source file not found on disk")

        # Read into DataFrame
        try:
            if src_path.suffix.lower() == ".csv":
                df = pd.read_csv(src_path)
            elif src_path.suffix.lower() in (".xls", ".xlsx"):
                df = pd.read_excel(src_path)
            else:
                raise HTTPException(status_code=400, detail="Unsupported file type")
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error reading source file: {e}")

        # Copy into dashboard uploads with a new dashboard file_id
        new_id = str(uuid.uuid4())
        dest_name = f"{new_id}_{src_path.name}"
        dest_path = UPLOAD_DIR / dest_name
        try:
            # Hard link or copy to avoid re-reading from temp locations
            try:
                os.link(src_path, dest_path)
            except Exception:
                import shutil
                shutil.copyfile(src_path, dest_path)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to store dataset for dashboard: {e}")

        # Register and persist manifest
        _register_file(new_id, dest_path, df, dest_name.split("_", 1)[1] if "_" in dest_name else dest_name)
        _file_manifest[new_id] = {
            "path": str(dest_path),
            "filename": dest_name.split("_", 1)[1] if "_" in dest_name else dest_name,
            "row_count": len(df),
            "column_count": len(df.columns),
            "source": {"origin": "cleaner", "file_id": src_id, "kind": source},
        }
        _persist_file_manifest(_file_manifest)

        return {
            "file_id": new_id,
            "filename": dest_name.split("_", 1)[1] if "_" in dest_name else dest_name,
            "row_count": len(df),
            "column_count": len(df.columns),
            "source": source,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Import from cleaner failed: {e}")
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file for dashboard visualization with robust CSV decoding and accurate error codes."""
    try:
        file_id = str(uuid.uuid4())
        file_path = UPLOAD_DIR / f"{file_id}_{file.filename}"

        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        try:
            filename_l = (file.filename or "").lower()
            df = None
            if filename_l.endswith(".csv"):
                # Try multiple encodings commonly seen on Windows and elsewhere
                encodings = [
                    "utf-8",
                    "utf-8-sig",
                    "cp1252",
                    "latin1",
                    "iso-8859-1",
                ]
                last_err: Exception | None = None
                for enc in encodings:
                    try:
                        df = pd.read_csv(file_path, encoding=enc)
                        last_err = None
                        break
                    except Exception as e:
                        last_err = e
                        continue
                if df is None:
                    # Final fallback: replace undecodable bytes to avoid hard crash
                    try:
                        df = pd.read_csv(file_path, encoding="utf-8", encoding_errors="replace")
                    except Exception as e2:
                        # Remove stored file before returning error
                        if file_path.exists():
                            os.remove(file_path)
                        msg = (
                            f"Unable to read CSV due to encoding issues. "
                            f"Tried {encodings}. Error: {last_err or e2}"
                        )
                        raise HTTPException(status_code=400, detail=f"Error processing file: {msg}")
            elif filename_l.endswith((".xls", ".xlsx")):
                # Let pandas choose the right engine; openpyxl is installed for .xlsx
                df = pd.read_excel(file_path)
            else:
                if file_path.exists():
                    os.remove(file_path)
                raise HTTPException(status_code=400, detail="Unsupported file type. Please upload CSV or Excel files only.")

            # Register in memory
            _register_file(file_id, file_path, df, file.filename)

            # Update and persist manifest
            _file_manifest[file_id] = {
                "path": str(file_path),
                "filename": file.filename,
                "row_count": len(df),
                "column_count": len(df.columns)
            }
            _persist_file_manifest(_file_manifest)

            return {
                "file_id": file_id,
                "filename": file.filename,
                "columns": df.columns.tolist(),
                "row_count": len(df),
                "column_count": len(df.columns),
            }

        except HTTPException:
            # Pass through intended HTTP errors (e.g., 400 for bad file/encoding)
            raise
        except Exception as e:
            if file_path.exists():
                os.remove(file_path)
            raise HTTPException(status_code=400, detail=f"Error processing file: {str(e)}")

    except HTTPException:
        # Do not wrap known HTTP errors as 500
        raise
    except Exception as e:
        logger.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")


@router.get("/file/{file_id}/columns")
async def get_file_columns(file_id: str):
    """Get columns for a specific file with robust per-column detection.

    Never fails the entire request due to a single problematic column; instead,
    defaults that column's type to 'text'.
    """
    try:
        if file_id not in file_registry:
            # Try to reload lazily from disk manifest
            if not _ensure_file_loaded(file_id):
                raise HTTPException(status_code=404, detail="File not found")

        df = file_registry[file_id]["df"]
        column_types = []
        for col in df.columns:
            try:
                inferred = detect_column_type(df[col])
                # Normalize unexpected None/empty values
                if not inferred or not isinstance(inferred, str):
                    inferred = "text"
                # Also include exact pandas dtype string for UI parity with cleaning interface
                dtype_str = str(df[col].dtype)
                column_types.append({"name": col, "type": inferred, "dtype": dtype_str})
            except Exception as col_err:
                logger.warning(f"Column type detection failed for '{col}': {col_err}")
                column_types.append({"name": col, "type": "text", "dtype": str(df[col].dtype) if col in df.columns else "object"})

        return {"columns": column_types}
    except HTTPException:
        # Propagate expected HTTP errors (e.g., 404)
        raise
    except Exception as e:
        logger.error(f"Error getting file columns: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get columns: {str(e)}")


@router.post("/visualize")
async def create_visualization(request: dict):
    """Create a visualization from uploaded file data"""
    try:
        if "file_id" not in request:
            raise HTTPException(status_code=400, detail="file_id is required")

        file_id = request["file_id"]
        file_info = file_registry.get(file_id)
        if not file_info:
            # Try lazy reload
            if not _ensure_file_loaded(file_id):
                raise HTTPException(status_code=404, detail="File not found")
            file_info = file_registry.get(file_id)

        df = file_info["df"]
        if df.empty:
            raise HTTPException(status_code=400, detail="Dataset is empty")

        visual_type = request.get("visualType", "bar")
        x_field = request.get("xField")
        y_field = request.get("yField")
        aggregate = request.get("aggregate", "sum")
        sort_order = request.get("sort", "desc")

        # Validate required fields
        if visual_type == "card" and not y_field:
            raise HTTPException(status_code=400, detail="Card visualization requires a Y-axis field")

        if visual_type in ["bar", "line", "area", "pie"] and not x_field:
            raise HTTPException(status_code=400, detail=f"{visual_type} chart requires an X-axis field")

        if visual_type == "scatter" and (not x_field or not y_field):
            raise HTTPException(status_code=400, detail="Scatter plot requires both X and Y fields")

        data = []

        # ----- CARD -----
        if visual_type == "card":
            df[y_field] = pd.to_numeric(df[y_field], errors="coerce")
            if aggregate == "count":
                value = len(df)
            elif aggregate == "sum":
                value = df[y_field].sum()
            elif aggregate == "avg":
                value = df[y_field].mean()
            elif aggregate == "min":
                value = df[y_field].min()
            elif aggregate == "max":
                value = df[y_field].max()
            else:
                value = df[y_field].sum()

            if pd.isna(value) or np.isinf(value):
                value = 0
            data = [{"name": y_field, "value": float(value)}]

        # ----- BAR / LINE / AREA -----
        elif visual_type in ["bar", "line", "area"]:
            if y_field:
                df[y_field] = pd.to_numeric(df[y_field], errors="coerce")
                if aggregate == "count":
                    grouped = df.groupby(x_field).size().reset_index(name="value")
                elif aggregate == "sum":
                    grouped = df.groupby(x_field)[y_field].sum().reset_index(name="value")
                elif aggregate == "avg":
                    grouped = df.groupby(x_field)[y_field].mean().reset_index(name="value")
                elif aggregate == "min":
                    grouped = df.groupby(x_field)[y_field].min().reset_index(name="value")
                elif aggregate == "max":
                    grouped = df.groupby(x_field)[y_field].max().reset_index(name="value")
                else:
                    grouped = df.groupby(x_field)[y_field].sum().reset_index(name="value")

                grouped = grouped.fillna(0)
                data = [{"name": str(r[x_field]), "value": float(r["value"])} for _, r in grouped.iterrows()]
            else:
                counts = df[x_field].value_counts().reset_index()
                counts.columns = [x_field, "value"]
                data = [{"name": str(r[x_field]), "value": float(r["value"])} for _, r in counts.iterrows()]

        # ----- PIE -----
        elif visual_type == "pie":
            if y_field:
                df[y_field] = pd.to_numeric(df[y_field], errors="coerce")
                grouped = df.groupby(x_field)[y_field].sum().reset_index(name="value")
            else:
                grouped = df[x_field].value_counts().reset_index()
                grouped.columns = [x_field, "value"]

            data = [{"name": str(r[x_field]), "value": float(r["value"])} for _, r in grouped.iterrows()]

        # ----- SCATTER -----
        elif visual_type == "scatter":
            df[y_field] = pd.to_numeric(df[y_field], errors="coerce")
            data = [
                {"name": str(r[x_field]), "value": float(r[y_field])}
                for _, r in df.dropna(subset=[x_field, y_field]).iterrows()
            ]

        else:
            raise HTTPException(status_code=400, detail=f"Unsupported visualization type: {visual_type}")

        # Filter out noisy pseudo-categories like 'Unknown'/'Error' (case-insensitive)
        try:
            data = [
                d for d in data
                if str(d.get("name", "")).strip().lower() not in ("unknown", "error")
            ]
        except Exception:
            # Non-fatal; keep original data if filtering fails
            pass

        # Sort data if requested
        if sort_order:
            reverse = sort_order.lower() == "desc"
            data = sorted(data, key=lambda x: x["value"], reverse=reverse)

        return {"data": data}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating visualization: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/file/{file_id}/data")
async def get_file_data(file_id: str, start: int = 0, limit: int = 100):
    """Get paginated file data preview"""
    try:
        if file_id not in file_registry:
            if not _ensure_file_loaded(file_id):
                raise HTTPException(status_code=404, detail="File not found")

        df = file_registry[file_id]["df"]
        # Slice safely and serialize using pandas to_json to ensure built-in types
        df_slice = df.iloc[start : start + limit]
        try:
            data_json = df_slice.to_json(orient="records", date_format="iso")
            data = json.loads(data_json)
        except Exception as e:
            # Fallback: coerce object columns to strings and retry
            try:
                df2 = df_slice.copy()
                obj_cols = list(df2.select_dtypes(include=["object"]).columns)
                for c in obj_cols:
                    df2[c] = df2[c].astype(str)
                data = json.loads(df2.to_json(orient="records", date_format="iso"))
            except Exception as e2:
                raise HTTPException(status_code=400, detail=f"Failed to serialize data preview: {e2}")

        return {"data": data, "total": int(len(df)), "start": int(start), "limit": int(limit)}
    except HTTPException:
        # Preserve explicit HTTP errors like 404 instead of converting to 500
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get data: {str(e)}")

@router.get("/visualizations")
async def get_visualizations(file_id: str = None):
    """Get all visualizations or visualizations for a specific file"""
    try:
        if file_id:
            visualizations = {k: v for k, v in visualizations_cache.items() if v.get("file_id") == file_id}
        else:
            visualizations = visualizations_cache
        return {"visualizations": list(visualizations.values())}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get visualizations: {str(e)}")

@router.get("/file/{file_id}/summary")
async def get_file_summary(file_id: str):
    """Return a lightweight data summary for a file (records count, simple data quality score)."""
    try:
        if file_id not in file_registry:
            if not _ensure_file_loaded(file_id):
                raise HTTPException(status_code=404, detail="File not found")

        df = file_registry[file_id]["df"]
        total_records = int(len(df))
        # Simple data quality: ratio of non-null cells over total cells, scaled to 0-100
        total_cells = int(df.shape[0] * max(df.shape[1], 1))
        non_null = int(df.notnull().sum().sum())
        data_quality_score = float(round((non_null / total_cells) * 100, 2)) if total_cells else 0.0

        return {
            "total_records": total_records,
            "data_quality_score": data_quality_score,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error computing file summary: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to compute file summary: {str(e)}")

@router.post("/visualizations")
async def save_visualization(visualization: dict):
    """Save a visualization"""
    try:
        viz_id = str(uuid.uuid4())
        visualization["id"] = viz_id
        visualization["created_at"] = datetime.now().isoformat()
        visualizations_cache[viz_id] = visualization
        return visualization
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save visualization: {str(e)}")

@router.post("/visualization/summary")
async def visualization_summary(request: VisualizationSummaryRequest, concise: bool = False):
    """Generate insights for current dashboard visuals; augments with Gemini if configured."""
    try:
        logger.info(
            "[viz/summary] concise=%s visuals=%s",
            concise,
            len(request.visuals) if getattr(request, "visuals", None) is not None else 0,
        )
        # Debug each visual briefly (type and data length)
        for i, v in enumerate(request.visuals or []):
            try:
                vtype = (getattr(v, 'type', None) or v.get('type') if isinstance(v, dict) else None)
                data = (getattr(v, 'data', None) or v.get('data') if isinstance(v, dict) else None)
                logger.info("[viz/summary] #%d type=%s data_len=%s", i+1, vtype, len(data) if isinstance(data, list) else None)
            except Exception:
                pass
        # File is optional for concise insights; if missing, use empty DataFrame
        df = pd.DataFrame()
        file_id = request.file_id
        if file_id:
            if file_id not in file_registry and not _ensure_file_loaded(file_id):
                logger.warning("File not found for insights; continuing with visuals only")
            if file_id in file_registry:
                df = file_registry[file_id]["df"]

        def _concise_per_chart_insights(visuals: list[dict]) -> list[str]:
            lines: list[str] = []
            for idx, v in enumerate(visuals):
                vtype = (getattr(v, 'type', None) or v.get('type') if isinstance(v, dict) else None) or "chart"
                data = (getattr(v, 'data', None) or v.get('data') if isinstance(v, dict) else None) or []
                x_field = getattr(v, 'xField', None) if not isinstance(v, dict) else v.get('xField')
                y_field = getattr(v, 'yField', None) if not isinstance(v, dict) else v.get('yField')
                agg = getattr(v, 'aggregate', None) if not isinstance(v, dict) else v.get('aggregate')
                try:
                    if not data:
                        # Skip visuals with no data instead of emitting noisy lines
                        continue
                    # Normalize data
                    items = []
                    for p in data:
                        name = str(p.get('name'))
                        val = p.get('value')
                        try:
                            val = float(val)
                        except Exception:
                            val = None
                        items.append((name, val))
                    items_num = [(n, vvv) for (n, vvv) in items if vvv is not None]
                    # Find top by value if numeric
                    top = max(items_num, key=lambda t: t[1]) if items_num else None

                    vtype_l = str(vtype).lower()
                    if vtype_l in ["bar", "histogram"]:
                        metric = (f"{agg} {y_field}" if y_field and agg else (y_field or (agg or "value")))
                        if len(items_num) == 0:
                            lines.append(f"{idx+1}. Insufficient numeric data")
                        elif len(items_num) == 1:
                            only = items_num[0]
                            lines.append(f"{idx+1}. {metric} {only[1]:,.2f} at {only[0]}")
                        elif len(items_num) == 2:
                            (n1, v1), (n2, v2) = items_num[0], items_num[1]
                            if v1 > v2:
                                diff = v1 - v2
                                lines.append(f"{idx+1}. {n1} {metric} {v1:,.2f} > {n2} {v2:,.2f} (+{diff:,.2f})")
                            elif v2 > v1:
                                diff = v2 - v1
                                lines.append(f"{idx+1}. {n2} {metric} {v2:,.2f} > {n1} {v1:,.2f} (+{diff:,.2f})")
                            else:
                                lines.append(f"{idx+1}. {n1} and {n2} equal at {v1:,.2f}")
                        else:
                            # More than two: report top and delta to second
                            sorted_items = sorted(items_num, key=lambda t: t[1], reverse=True)
                            top1 = sorted_items[0]
                            top2 = sorted_items[1]
                            delta = top1[1] - top2[1]
                            lines.append(f"{idx+1}. Highest {metric} {top1[1]:,.2f} at {top1[0]} (+{delta:,.2f} vs next)")
                    elif vtype_l in ["line", "area"]:
                        # Trend detection on ordered values
                        series = [vv for _, vv in items if vv is not None]
                        if len(series) >= 2:
                            try:
                                import numpy as _np  # local import to avoid global issues
                                x_idx = _np.arange(len(series))
                                slope = float(_np.polyfit(x_idx, series, 1)[0])
                                direction = "increasing" if slope > 0 else ("decreasing" if slope < 0 else "flat")
                                last_val = series[-1]
                                metric = y_field or "value"
                                lines.append(f"{idx+1}. {metric} {direction}; latest {last_val:,.2f}")
                            except Exception:
                                if top and top[1] is not None:
                                    metric = y_field or "value"
                                    lines.append(f"{idx+1}. Highest {metric} {top[1]:,.2f} at {top[0]}")
                                else:
                                    lines.append(f"{idx+1}. Insufficient data for trend")
                        else:
                            if top and top[1] is not None:
                                metric = y_field or "value"
                                lines.append(f"{idx+1}. Highest {metric} {top[1]:,.2f} at {top[0]}")
                            else:
                                lines.append(f"{idx+1}. Insufficient data for trend")
                    elif vtype_l == "scatter":
                        # Without explicit x numeric values in payload, report peak y
                        if top and top[1] is not None:
                            metric = y_field or "value"
                            lines.append(f"{idx+1}. Highest {metric} {top[1]:,.2f} at {top[0]}")
                        else:
                            lines.append(f"{idx+1}. Insufficient numeric data")
                    elif str(vtype).lower() == "pie":
                        total = sum(vv for _, vv in items if vv is not None) or 0.0
                        if len(items_num) == 0 or total == 0:
                            # Skip noisily; handled by empty-data skip above
                            continue
                        if len(items_num) == 1:
                            n, vnum = items_num[0]
                            pct = (vnum / total) * 100 if total > 0 else 0
                            lines.append(f"{idx+1}. {n} {vnum:,.2f} ({pct:.1f}%)")
                        elif len(items_num) == 2:
                            (n1, v1), (n2, v2) = items_num[0], items_num[1]
                            if v1 >= v2:
                                diff_pp = ((v1 - v2) / total) * 100
                                lines.append(f"{idx+1}. {n1} share > {n2} by {diff_pp:.1f}pp")
                            else:
                                diff_pp = ((v2 - v1) / total) * 100
                                lines.append(f"{idx+1}. {n2} share > {n1} by {diff_pp:.1f}pp")
                        else:
                            # 3+ slices: largest and gap vs next
                            sorted_items = sorted(items_num, key=lambda t: t[1], reverse=True)
                            top1 = sorted_items[0]
                            top2 = sorted_items[1]
                            pct1 = (top1[1] / total) * 100
                            gap_pp = ((top1[1] - top2[1]) / total) * 100
                            lines.append(f"{idx+1}. Largest share {top1[0]} ({pct1:.1f}%), +{gap_pp:.1f}pp vs next")
                    elif str(vtype).lower() == "card":
                        # Single value card
                        val = items[0][1]
                        metric = y_field or agg or "value"
                        if val is not None:
                            try:
                                val_num = float(val)
                                if abs(val_num - int(val_num)) < 1e-9:
                                    lines.append(f"{idx+1}. {metric} is {int(val_num):,}")
                                else:
                                    lines.append(f"{idx+1}. {metric} is {val_num:,.2f}")
                            except Exception:
                                lines.append(f"{idx+1}. {metric} is {val}")
                        else:
                            lines.append(f"{idx+1}. {metric} not available")
                    else:
                        # Fallback generic
                        if top and top[1] is not None:
                            lines.append(f"{idx+1}. Top {top[0]} with {top[1]:,.2f}")
                        else:
                            lines.append(f"{idx+1}. No key insight available")
                except Exception as _e:
                    lines.append(f"{idx+1}. Insight generation failed")
            # If no lines were generated (e.g., all visuals empty), provide a single helpful message
            return lines if lines else ["No charts with data available for insights"]

        def _sentences_per_chart(visuals: list[dict], df_columns: list[str] | None = None) -> list[str]:
            """Generate natural-language sentences summarizing each chart."""
            out: list[str] = []
            df_columns_l = [c.lower() for c in (df_columns or [])]

            def _plural(noun: str) -> str:
                if noun.endswith('y') and noun[-2:] not in ('ay','ey','iy','oy','uy'):
                    return noun[:-1] + 'ies'
                if noun.endswith('s'):
                    return noun
                return noun + 's'

            def _entity_noun_from_columns(default: str = "records") -> str:
                # Heuristics to name the population
                for key, noun in (
                    ("employee", "employees"),
                    ("emp", "employees"),
                    ("student", "students"),
                    ("order", "orders"),
                    ("customer", "customers"),
                    ("sale", "sales"),
                    ("ticket", "tickets"),
                ):
                    if any(key in c for c in df_columns_l):
                        return noun
                return default
            for v in visuals:
                try:
                    vtype = (getattr(v, 'type', None) or v.get('type') if isinstance(v, dict) else None) or "chart"
                    data = (getattr(v, 'data', None) or v.get('data') if isinstance(v, dict) else None) or []
                    x_field = getattr(v, 'xField', None) if not isinstance(v, dict) else v.get('xField')
                    y_field = getattr(v, 'yField', None) if not isinstance(v, dict) else v.get('yField')
                    agg = getattr(v, 'aggregate', None) if not isinstance(v, dict) else v.get('aggregate')

                    if not data:
                        continue

                    def _metric_phrase():
                        agg_l = (str(agg).lower() if agg else None)
                        if y_field and agg_l:
                            if agg_l == "sum":
                                return f"total {y_field}"
                            if agg_l == "avg":
                                return f"average {y_field}"
                            if agg_l == "count":
                                return f"count of {y_field}"
                            return f"{agg} of {y_field}"
                        if y_field:
                            return str(y_field)
                        if agg_l:
                            return str(agg_l)
                        return "value"

                    def _fmt(val: float) -> str:
                        try:
                            vnum = float(val)
                            if abs(vnum) >= 1_000_000_000:
                                return f"{vnum/1_000_000_000:.1f}B"
                            if abs(vnum) >= 1_000_000:
                                return f"{vnum/1_000_000:.1f}M"
                            if abs(vnum) >= 1_000:
                                return f"{vnum/1_000:.1f}K"
                            if abs(vnum - int(vnum)) < 1e-9:
                                return f"{int(vnum):,}"
                            return f"{vnum:,.2f}"
                        except Exception:
                            return str(val)

                    items = []
                    for p in data:
                        name = str(p.get('name'))
                        try:
                            val = float(p.get('value'))
                        except Exception:
                            val = None
                        items.append((name, val))
                    items_num = [(n, vv) for (n, vv) in items if vv is not None]
                    if not items_num:
                        continue

                    vtype_l = str(vtype).lower()
                    metric = _metric_phrase()

                    if vtype_l in ["bar", "histogram"]:
                        if len(items_num) == 1:
                            n, val = items_num[0]
                            out.append(f"{metric.capitalize()} at {n} is {_fmt(val)}.")
                        elif len(items_num) == 2:
                            (n1, v1), (n2, v2) = items_num[0], items_num[1]
                            if v1 >= v2:
                                out.append(f"{n1} {metric} is higher than {n2} by {_fmt(v1 - v2)} ({_fmt(v1)} vs {_fmt(v2)}).")
                            else:
                                out.append(f"{n2} {metric} is higher than {n1} by {_fmt(v2 - v1)} ({_fmt(v2)} vs {_fmt(v1)}).")
                        else:
                            sorted_items = sorted(items_num, key=lambda t: t[1], reverse=True)
                            (tn, tv), (sn, sv) = sorted_items[0], sorted_items[1]
                            out.append(f"{tn} has the highest {metric} ({_fmt(tv)}), leading {sn} by {_fmt(tv - sv)}.")
                    elif vtype_l in ["line", "area"]:
                        series = [vv for _, vv in items_num]
                        if len(series) >= 2:
                            first, last = series[0], series[-1]
                            direction = "increasing" if last > first else ("decreasing" if last < first else "flat")
                            out.append(f"{metric.capitalize()} is {direction}; latest value is {_fmt(last)}.")
                        else:
                            out.append(f"Latest {metric} value is {_fmt(series[0])}.")
                    elif vtype_l == "pie":
                        total = sum(vv for _, vv in items_num) or 0.0
                        if len(items_num) == 1 and total > 0:
                            n, vnum = items_num[0]
                            pct = (vnum / total) * 100 if total else 0
                            out.append(f"{n} holds {pct:.1f}% of the total.")
                        elif len(items_num) == 2 and total > 0:
                            (n1, v1), (n2, v2) = items_num
                            if v1 >= v2:
                                gap_pp = ((v1 - v2) / total) * 100
                                out.append(f"{n1} has a larger share than {n2} by {gap_pp:.1f} percentage points.")
                            else:
                                gap_pp = ((v2 - v1) / total) * 100
                                out.append(f"{n2} has a larger share than {n1} by {gap_pp:.1f} percentage points.")
                        elif len(items_num) >= 3 and total > 0:
                            sorted_items = sorted(items_num, key=lambda t: t[1], reverse=True)
                            (tn, tv), (sn, sv) = sorted_items[0], sorted_items[1]
                            pct1 = (tv / total) * 100
                            gap_pp = ((tv - sv) / total) * 100
                            out.append(f"{tn} holds the largest share ({pct1:.1f}%), leading by {gap_pp:.1f} percentage points.")
                    elif vtype_l == "card":
                        val = items_num[0][1]
                        # Specialized phrasing for counts
                        agg_l = (str(agg).lower() if agg else None)
                        if agg_l == "count":
                            noun = "records" if (not y_field or str(y_field).lower() == "id") else _plural(str(y_field))
                            # Try to refine noun from dataset columns when y_field is 'id' or generic
                            if not y_field or str(y_field).lower() in ("id", "index"):
                                noun = _entity_noun_from_columns(noun)
                            out.append(f"The total number of {noun} is {_fmt(val)}.")
                        elif y_field and agg_l == "sum":
                            out.append(f"Total {y_field} is {_fmt(val)}.")
                        elif y_field and agg_l == "avg":
                            out.append(f"Average {y_field} is {_fmt(val)}.")
                        else:
                            out.append(f"{(y_field or 'value').capitalize()} is {_fmt(val)}.")
                except Exception:
                    continue
            return out

        # Base statistical summary
        base = summary_service.generate_summary([v for v in request.visuals], df)

        if concise:
            concise_lines = _concise_per_chart_insights([v for v in request.visuals])
            sentences = _sentences_per_chart([v for v in request.visuals], df.columns.tolist() if not df.empty else [])
            summary_text = "\n".join(sentences).strip()
            logger.info("[viz/summary] produced %d concise lines and %d sentence(s)", len(concise_lines), len(sentences))
            return {
                "summary": summary_text,
                "insights": concise_lines,
                "correlations": [],
                "trends": [],
                "recommendations": [],
                "confidence_score": base.confidence_score,
                "generated_at": base.generated_at.isoformat(),
            }

        # Optionally augment with Gemini LLM (non-concise mode)
        extra_insights: list[str] = []
        if getattr(Config, "GOOGLE_API_KEY", None) and genai is not None:
            try:
                model = genai.GenerativeModel("gemini-1.5-pro")
                charts_brief = []
                for v in request.visuals[:6]:
                    points = []
                    try:
                        for p in v.data[:10]:
                            name = str(p.get("name"))
                            val = p.get("value")
                            points.append(f"{name}: {val}")
                    except Exception:
                        pass
                    charts_brief.append(
                        f"- {v.title or v.type} ({v.type}) X:{getattr(v,'xField',None)} Y:{getattr(v,'yField',None)} Agg:{getattr(v,'aggregate',None)}\n  Data: "
                        + ", ".join(points)
                    )

                prompt = (
                    "You are a data analyst. Given the following dashboard charts, write 5-8 crisp insights (bullets) that a business user would find useful. "
                    "Prefer specifics (segments, anomalies, top/bottom, trends). Avoid restating axis names. Keep each bullet under 160 characters.\n\n"
                    "Charts:\n" + "\n".join(charts_brief)
                )

                resp = model.generate_content(prompt)
                text = (resp.text or "").strip()
                for line in text.splitlines():
                    s = line.strip("- •\t ")
                    if len(s) > 0:
                        extra_insights.append(s)
            except Exception as e:
                logger.warning(f"Gemini insight generation failed: {e}")

        merged_insights = []
        seen = set()
        for s in list(base.insights) + extra_insights:
            key = s.lower().strip()
            if key not in seen:
                seen.add(key)
                merged_insights.append(s)

        return {
            "summary": base.summary,
            "insights": merged_insights,
            "correlations": base.correlations,
            "trends": base.trends,
            "recommendations": base.recommendations,
            "confidence_score": base.confidence_score,
            "generated_at": base.generated_at.isoformat(),
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating visualization summary: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate insights: {str(e)}")

@router.get("/history/list")
async def get_dashboard_history():
    """Get list of saved dashboards"""
    try:
        # Return sorted by created_at/timestamp desc if present
        dashboards = list(saved_dashboards.values())
        def _ts(d: Dict[str, Any]):
            return d.get("created_at") or d.get("timestamp") or ""
        dashboards.sort(key=_ts, reverse=True)
        return {"dashboards": dashboards}
    except Exception as e:
        logger.error(f"Error getting dashboard history: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get dashboard history: {str(e)}")

@router.post("/history/save")
async def save_dashboard(dashboard: dict):
    """Save dashboard configuration"""
    try:
        dashboard_id = str(uuid.uuid4())
        dashboard["id"] = dashboard_id
        dashboard["created_at"] = datetime.now().isoformat()
        saved_dashboards[dashboard_id] = dashboard
        _persist_saved_dashboards_to_disk()
        return dashboard
    except Exception as e:
        logger.error(f"Error saving dashboard: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to save dashboard: {str(e)}")

@router.get("/history/{dashboard_id}")
async def get_dashboard(dashboard_id: str):
    """Get a specific dashboard configuration"""
    try:
        if dashboard_id not in saved_dashboards:
            raise HTTPException(status_code=404, detail="Dashboard not found")
        return saved_dashboards[dashboard_id]
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting dashboard: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get dashboard: {str(e)}")

@router.delete("/history/{dashboard_id}")
async def delete_dashboard(dashboard_id: str):
    """Delete a saved dashboard"""
    try:
        if dashboard_id not in saved_dashboards:
            raise HTTPException(status_code=404, detail="Dashboard not found")
        del saved_dashboards[dashboard_id]
        _persist_saved_dashboards_to_disk()
        return {"message": "Dashboard deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting dashboard: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete dashboard: {str(e)}")

@router.put("/history/{dashboard_id}")
async def update_dashboard(dashboard_id: str, payload: dict):
    """Update an existing saved dashboard (name, visuals, layout, file metadata)."""
    try:
        if dashboard_id not in saved_dashboards:
            raise HTTPException(status_code=404, detail="Dashboard not found")

        existing = saved_dashboards[dashboard_id]

        # Merge allowed fields
        for key in [
            "name",
            "layout",
            "visuals",
            "file_id",
            "fileId",
            "fileName",
            "timestamp",
        ]:
            if key in payload:
                existing[key] = payload[key]

        # Maintain created_at, update updated_at
        existing.setdefault("created_at", datetime.now().isoformat())
        existing["updated_at"] = datetime.now().isoformat()

        saved_dashboards[dashboard_id] = existing
        _persist_saved_dashboards_to_disk()
        return existing
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating dashboard: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update dashboard: {str(e)}")

@router.get("/recommendations")
async def get_visualization_recommendations(file_id: str, x_field: str = None, y_field: str = None):
    """Get visualization recommendations based on selected fields"""
    try:
        if file_id not in file_registry:
            if not _ensure_file_loaded(file_id):
                raise HTTPException(status_code=404, detail="File not found")

        df = file_registry[file_id]["df"]
        x_type = detect_column_type(df[x_field]) if x_field else None
        y_type = detect_column_type(df[y_field]) if y_field else None
        
        recommendations = get_recommended_visualizations(x_type, y_type)
        return {"recommendations": recommendations}
    except Exception as e:
        logger.error(f"Error getting recommendations: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get recommendations: {str(e)}")



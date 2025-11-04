from pydantic import BaseModel
from typing import Optional, List
from app.models.file_model import CleaningSuggestion

class FileUploadResponse(BaseModel):
    id: str
    filename: str
    file_path: str
    size: int
    upload_date: str
    message: str
    cleaning_suggestions: Optional[List[CleaningSuggestion]] = None

class FileUploadRequest(BaseModel):
    file: Optional[str] = None
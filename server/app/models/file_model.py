from pydantic import BaseModel
from typing import Optional, List

class CleaningSuggestion(BaseModel):
    field: str
    issue: str
    suggestion: Optional[str] = ""  # Default to empty string if not provided

class FileMetadata(BaseModel):
    id: Optional[str] = None
    filename: str
    file_path: str
    size: int
    upload_date: str
    rows: Optional[int] = None
    columns: Optional[int] = None
    cleaning_suggestions: Optional[List[CleaningSuggestion]] = None

    class Config:
        arbitrary_types_allowed = True
import os
from app.config import Config

def get_upload_path(filename):
    """
    Generate the full path for saving the uploaded file.
    """
    return Config.UPLOAD_DIR / filename
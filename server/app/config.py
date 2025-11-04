import os
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables
load_dotenv()

class Config:
    MONGO_URI = os.getenv("MONGO_URI")
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
    SECRET_KEY = os.getenv("SECRET_KEY")
    PORT = int(os.getenv("PORT", 8000))
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
    DATABASE_NAME = os.getenv("DATABASE_NAME", "data_cleaning_db")
    @classmethod
    def ensure_upload_dir(cls):
        cls.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
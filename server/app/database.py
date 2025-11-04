"""
Lightweight database adapter.

If pymongo is available, connects to MongoDB using Config.MONGO_URI.
If not, provides in-memory no-op collections so the API (especially analytics dashboard)
can start without database being installed or configured. This avoids hard crashes
when other routers import collections for optional features.

Also includes SQLAlchemy setup for user authentication with SQLite.
"""

from app.config import Config
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
import os
from typing import Generator

# SQLAlchemy setup for user authentication
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./insightmate.db")

# For SQLite, we use StaticPool for better concurrency handling
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        echo=False,
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Lazy table initialization guard (ensures tables exist even if lifespan isn't triggered)
_tables_initialized = False

def _ensure_tables():
    global _tables_initialized
    if not _tables_initialized:
        try:
            from app.models.user_model import Base  # import here to avoid circulars
            Base.metadata.create_all(bind=engine)
            _tables_initialized = True
        except Exception:
            # Don't crash import path; errors will surface on first DB use
            pass

def get_db() -> Generator[Session, None, None]:
    """Get database session dependency"""
    # Make sure tables exist (helps when app lifespan didn't run for any reason)
    _ensure_tables()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Create all tables
def init_db():
    """Initialize database tables"""
    from app.models.user_model import Base
    Base.metadata.create_all(bind=engine)

# MongoDB connection (existing code)
try:
    from pymongo import MongoClient  # type: ignore

    client = MongoClient(Config.MONGO_URI)
    db = client["data_cleaning_db"]
    files_collection = db["files"]
    dashboard_history_collection = db["dashboard_history"]
    dashboards_history_collection = db["dashboards_history"]
    # Provide a dedicated collection for dashboard visualizations
    dashboard_collection = db["dashboard_visualizations"]

    def close_mongo_connection():
        try:
            client.close()
        except Exception:
            pass

except Exception:
    # Fallback in-memory stub when pymongo is unavailable
    class _InMemoryCursor(list):
        def sort(self, *args, **kwargs):
            return self
        def skip(self, *args, **kwargs):
            return self
        def limit(self, *args, **kwargs):
            return self

    class _InMemoryCollection:
        def __init__(self):
            self._docs = []
        def find_one(self, *args, **kwargs):
            return None
        def find(self, *args, **kwargs):
            return _InMemoryCursor()
        def update_one(self, *args, **kwargs):
            return {"modified_count": 0}
        def delete_one(self, *args, **kwargs):
            return {"deleted_count": 0}
        def count_documents(self, *args, **kwargs):
            return 0

    files_collection = _InMemoryCollection()
    dashboard_history_collection = _InMemoryCollection()
    dashboards_history_collection = _InMemoryCollection()
    # Dedicated in-memory collection for dashboard visualizations
    dashboard_collection = _InMemoryCollection()

    def close_mongo_connection():
        pass

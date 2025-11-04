from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import sys
from pathlib import Path

# Ensure the 'server' directory is on sys.path so 'app' absolute imports work
try:
    _THIS_DIR = Path(__file__).resolve().parent  # .../server/app
    _SERVER_DIR = _THIS_DIR.parent               # .../server
    if str(_SERVER_DIR) not in sys.path:
        sys.path.insert(0, str(_SERVER_DIR))
except Exception:
    # Best-effort; don't block app startup on path adjustments
    pass

from app.routers.file_router import router as file_router
from app.routers.dashboard_router import router as dashboard_router
from app.routers.chat import router as chat_router
from app.routers.auth import router as auth_router
# from app.routers.dashboard_history import router as dashboard_history_router  # removed: file not present
# Optional DB cleanup disabled to avoid startup dependency on pymongo
from app.config import Config
from app.services.chat_service import initialize_chat_service, cleanup_chat_service
from app.database import init_db
import logging
import os
# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Define lifespan handler
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic
    Config.ensure_upload_dir()
    init_db()  # Initialize database tables
    initialize_chat_service()  # Initialize chat service with Chroma DB
    logger.info("Application started - Database initialized")

    yield  # App is running

    # Shutdown logic
    cleanup_chat_service()  # Cleanup chat service and Chroma DB
    # close_mongo_connection()
    logger.info("Application shutdown - Cleanup completed")

# Create app with lifespan
app = FastAPI(
    title="InsightMate AI",
    version="1.0.0",
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:4028",
        "http://127.0.0.1:4028",
        "*"  # Allow all origins in development
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers with proper prefixes
app.include_router(auth_router, tags=["auth"])  # Auth router handles its own prefix
app.include_router(file_router, prefix="/api/files", tags=["files"])
app.include_router(dashboard_router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])

# Root endpoint
@app.get("/")
async def root():
    return {"message": "InsightMate AI API is running"}

# Health check endpoint
@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}
# Run the application
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",  # Bind to all interfaces for Render
        port=int(Config.PORT),  # Ensure it's an integer
        log_level="info",
        reload=False  # Disable reload for production
    )

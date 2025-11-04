from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.chat_service import (
    create_new_chat,
    upload_file_to_chat,
    get_all_chats,
    get_chat_history,
    process_chat_message,
    delete_chat
)
from app.schemas.chat_schemas import ChatMessage
import logging

logger = logging.getLogger(__name__)
# Define router without a prefix (main mounts it under /api/chat)
router = APIRouter(tags=["chat"])

# ---------- Create a New Chat ----------
@router.post("/new_chat")
async def new_chat():
    """Create a new blank chat session"""
    try:
        chat_id = create_new_chat()
        logger.info(f"🆕 New chat created: {chat_id}")
        return {"chat_id": chat_id, "status": "success"}
    except Exception as e:
        logger.exception(f"❌ Error creating new chat: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create chat: {str(e)}")

# ---------- Upload File ----------
@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a CSV/Excel file and initialize the chat session"""
    try:
        # Validate file type
        if not file.filename.lower().endswith((".csv", ".xlsx", ".xls")):
            raise HTTPException(
                status_code=400, 
                detail="Please upload a CSV or Excel file (.csv, .xlsx, .xls)"
            )

        logger.info(f"📂 Received file: {file.filename} ({file.content_type})")
        
        # Process the file
        chat_id, ai_msg = await upload_file_to_chat(file)
        
        logger.info(f"✅ File {file.filename} processed successfully (chat_id={chat_id})")

        return {
            "chat_id": chat_id,
            "message": ai_msg,
            "status": "success"
        }
        
    except HTTPException:
        raise
    except ValueError as ve:
        logger.error(f"❌ Validation error: {ve}")
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.exception(f"❌ Error in upload_file: {e}")
        raise HTTPException(
            status_code=500, 
            detail=f"File upload failed: {str(e)}"
        )

# ---------- Get All Chats ----------
@router.get("/all")
def get_chats():
    """Get summary of all active chat sessions"""
    try:
        chats = get_all_chats()
        logger.info(f"📊 Returning all active chats: {len(chats)} chats")
        return {"chats": chats, "status": "success"}
    except Exception as e:
        logger.exception(f"❌ Error fetching chats: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch chats: {str(e)}")

# ---------- Get Chat History ----------
@router.get("/{chat_id}")
def get_chat(chat_id: str):
    """Get chat history by ID"""
    try:
        history = get_chat_history(chat_id)
        if not history:
            logger.warning(f"❌ Chat not found: {chat_id}")
            raise HTTPException(status_code=404, detail="Chat not found")
        
        logger.info(f"📜 Returning chat history for: {chat_id}")
        return {
            "messages": history["messages"],
            "file_name": history["file_name"],
            "status": "success"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"❌ Error fetching chat history: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch chat: {str(e)}")

# ---------- Send a Message ----------
@router.post("/{chat_id}")
async def chat_with_data(chat_id: str, body: ChatMessage):
    """Ask a question about the uploaded dataset"""
    try:
        # Validate input
        if not body or not body.message or not body.message.strip():
            raise HTTPException(status_code=400, detail="Message cannot be empty")

        logger.info(f"💬 User query in chat {chat_id}: {body.message}")
        
        # Process the message
        message = process_chat_message(chat_id, body.message.strip())
        
        return {
            "message": message,
            "status": "success"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"❌ Error processing user query: {e}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error processing query: {str(e)}"
        )

# ---------- Delete a Chat ----------
@router.delete("/{chat_id}")
def delete_chat_endpoint(chat_id: str):
    """Delete a specific chat session"""
    try:
        success = delete_chat(chat_id)
        if not success:
            raise HTTPException(status_code=404, detail="Chat not found")
        
        logger.info(f"🗑️ Chat deleted: {chat_id}")
        return {"status": "success", "message": "Chat deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"❌ Error deleting chat: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to delete chat: {str(e)}")
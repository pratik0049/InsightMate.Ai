import os
import uuid
import io
import re
import difflib
import pandas as pd
from datetime import datetime
from fastapi import UploadFile
import logging
import json
from pathlib import Path
from app.config import Config

# Optional dependencies: guard imports so API can start without them
try:
    from langchain_google_genai import ChatGoogleGenerativeAI  # type: ignore
    from langchain.agents import AgentType  # type: ignore
    from langchain_experimental.agents.agent_toolkits.pandas.base import create_pandas_dataframe_agent  # type: ignore
except Exception:  # ImportError and others
    ChatGoogleGenerativeAI = None  # type: ignore
    AgentType = None  # type: ignore
    create_pandas_dataframe_agent = None  # type: ignore

try:
    from chromadb import Client  # type: ignore
except Exception:
    Client = None  # type: ignore

try:
    import google.generativeai as genai  # type: ignore
except Exception:
    genai = None  # type: ignore

# -------------------------------------------------------------
# Logging Configuration
# -------------------------------------------------------------
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# -------------------------------------------------------------
# Global Variables
# -------------------------------------------------------------
chat_data = {}  # In-memory chat sessions
client = Client() if Client is not None else None  # Chroma client (optional)

# Resolve important directories absolutely
_SERVICES_DIR = Path(__file__).resolve().parent            # .../server/app/services
_APP_DIR = _SERVICES_DIR.parent                            # .../server/app
_SERVER_DIR = _APP_DIR.parent                              # .../server

# Primary chat store location (canonical)
CHAT_STORE_DIR = (_SERVER_DIR / "chat_store").resolve()   # .../server/chat_store
# Legacy/fallback locations to search when loading existing chats
_LEGACY_CHAT_DIRS: list[Path] = [
    (_APP_DIR / "chat_store").resolve(),                 # .../server/app/chat_store (older builds)
]

CHAT_UPLOAD_DIR = Path(Config.UPLOAD_DIR) / "chat"

# -------------------------------------------------------------
# Helper Functions
# -------------------------------------------------------------
def ensure_chroma_db():
    """Ensure ChromaDB directory exists"""
    db_path = "./chroma_db"
    if not os.path.exists(db_path):
        os.makedirs(db_path)
        logger.info(f"Created chroma_db directory at {db_path}")

def ensure_chat_dirs():
    CHAT_STORE_DIR.mkdir(parents=True, exist_ok=True)
    CHAT_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    logger.info(f"Chat store at {CHAT_STORE_DIR.resolve()}, uploads at {CHAT_UPLOAD_DIR.resolve()}")

def _chat_meta_path(chat_id: str) -> Path:
    return CHAT_STORE_DIR / f"{chat_id}.json"

def _find_meta_file(chat_id: str) -> Path | None:
    """Find the metadata file for a chat across primary and legacy directories."""
    candidates = [CHAT_STORE_DIR] + [p for p in _LEGACY_CHAT_DIRS if p]
    fname = f"{chat_id}.json"
    for d in candidates:
        try:
            p = d / fname
            if p.exists():
                return p
        except Exception:
            continue
    return None

def _persist_chat(chat_id: str):
    try:
        if chat_id not in chat_data:
            return
        rec = chat_data[chat_id]
        meta = {
            "id": chat_id,
            "title": rec.get("title"),
            "file_name": rec.get("file_name"),
            "file_path": rec.get("file_path"),
            "created_at": rec.get("created_at").isoformat() if rec.get("created_at") else datetime.now().isoformat(),
            "history": rec.get("history", []),
        }
        content = json.dumps(meta, ensure_ascii=False, indent=2)
        _chat_meta_path(chat_id).write_text(content)
        logger.debug(f"Persisted chat {chat_id}: {len(rec.get('history', []))} messages")
    except Exception as e:
        logger.warning(f"Failed to persist chat {chat_id}: {e}")

def _load_chats_from_disk():
    loaded = 0
    seen: set[str] = set()
    scan_dirs = [CHAT_STORE_DIR] + [p for p in _LEGACY_CHAT_DIRS if p]
    for d in scan_dirs:
        try:
            d.mkdir(parents=True, exist_ok=True)
        except Exception:
            pass
        for f in d.glob("*.json"):
            try:
                chat_id = f.stem
                if chat_id in seen:
                    continue
                content = f.read_text().strip()
                if not content:
                    logger.debug(f"Skipping empty chat file: {f.name}")
                    continue
                meta = json.loads(content)
                chat_id = meta.get("id") or chat_id
                seen.add(chat_id)

                # Load dataframe if file exists
                df = None
                fp = meta.get("file_path")
                if fp and os.path.exists(fp):
                    try:
                        if fp.lower().endswith(".csv"):
                            df = pd.read_csv(fp)
                        elif fp.lower().endswith((".xls", ".xlsx")):
                            df = pd.read_excel(fp)
                    except Exception as e:
                        logger.warning(f"Failed to load DataFrame for chat {chat_id}: {e}")

                # Parse created_at safely
                created_at = datetime.now()
                if meta.get("created_at"):
                    try:
                        created_at = datetime.fromisoformat(meta["created_at"])
                    except Exception:
                        pass

                chat_data[chat_id] = {
                    "df": df,
                    "agent": None,  # Not persisted
                    "history": meta.get("history", []),
                    "title": meta.get("title"),
                    "file_name": meta.get("file_name"),
                    "file_path": fp,
                    "created_at": created_at,
                    "vectorstore": None,
                }

                # Backfill: ensure at least one message exists so history isn't empty when revisited
                try:
                    if not chat_data[chat_id]["history"]:
                        if df is not None and chat_data[chat_id].get("file_name"):
                            # Create dataset intro (similar to upload flow)
                            shape = df.shape
                            columns = df.columns.tolist()
                            preview = df.head(5).to_string(index=False)
                            ai_msg = {
                                "type": "ai",
                                "content": (
                                    f"✅ File '{chat_data[chat_id]['file_name']}' loaded.\n\n"
                                    f"📊 **Dataset Overview:**\n"
                                    f"• Rows: {shape[0]}\n"
                                    f"• Columns: {shape[1]}\n"
                                    f"• Column Names: {', '.join(columns)}\n\n"
                                    f"**First 5 rows preview:**\n```\n{preview}\n```\n\n"
                                    "💬 You can now ask questions about this data!"
                                ),
                                "visualization": None,
                                "time": datetime.now().strftime("%H:%M"),
                            }
                            chat_data[chat_id]["history"].append(ai_msg)
                        else:
                            # Create welcome message for blank chats
                            welcome_msg = {
                                "type": "ai",
                                "content": (
                                    "👋 Hey there! I'm your AI data analyst assistant.\n\n"
                                    "Upload your CSV or Excel file, and I'll help you:\n"
                                    "• Analyze trends and patterns\n"
                                    "• Create beautiful visualizations\n"
                                    "• Answer questions about your data\n"
                                    "• Generate insights automatically\n\n"
                                    "What would you like to explore today?"
                                ),
                                "visualization": None,
                                "time": datetime.now().strftime("%H:%M"),
                            }
                            chat_data[chat_id]["history"].append(welcome_msg)
                        _persist_chat(chat_id)
                except Exception:
                    pass

                loaded += 1
            except json.JSONDecodeError as e:
                logger.warning(f"Failed to parse JSON from {f}: {e}")
            except Exception as e:
                logger.warning(f"Failed to load chat from {f}: {e}")
    if loaded:
        logger.info(f"Loaded {loaded} chats from disk")

def _load_chat_from_disk(chat_id: str) -> bool:
    """Lazy-load a single chat by id from disk if present. Returns True if loaded."""
    try:
        f = _find_meta_file(chat_id)
        if f is None or not f.exists():
            return False
        content = f.read_text().strip()
        if not content:
            return False
        meta = json.loads(content)
        # Load dataframe if file exists
        df = None
        fp = meta.get("file_path")
        if fp and os.path.exists(fp):
            try:
                if fp.lower().endswith(".csv"):
                    df = pd.read_csv(fp)
                elif fp.lower().endswith((".xls", ".xlsx")):
                    df = pd.read_excel(fp)
            except Exception:
                df = None
        created_at = datetime.now()
        if meta.get("created_at"):
            try:
                created_at = datetime.fromisoformat(meta["created_at"])
            except Exception:
                pass
        chat_data[chat_id] = {
            "df": df,
            "agent": None,
            "history": meta.get("history", []),
            "title": meta.get("title"),
            "file_name": meta.get("file_name"),
            "file_path": fp,
            "created_at": created_at,
            "vectorstore": None,
        }
        # Backfill a first message if empty
        try:
            if not chat_data[chat_id]["history"]:
                fname = chat_data[chat_id].get("file_name")
                df_local = chat_data[chat_id].get("df")
                if df_local is not None and fname:
                    shape = df_local.shape
                    columns = df_local.columns.tolist()
                    preview = df_local.head(5).to_string(index=False)
                    ai_msg = {
                        "type": "ai",
                        "content": (
                            f"✅ File '{fname}' loaded.\n\n"
                            f"📊 **Dataset Overview:**\n"
                            f"• Rows: {shape[0]}\n"
                            f"• Columns: {shape[1]}\n"
                            f"• Column Names: {', '.join(columns)}\n\n"
                            f"**First 5 rows preview:**\n```\n{preview}\n```\n\n"
                            "💬 You can now ask questions about this data!"
                        ),
                        "visualization": None,
                        "time": datetime.now().strftime("%H:%M"),
                    }
                    chat_data[chat_id]["history"].append(ai_msg)
                else:
                    welcome_msg = {
                        "type": "ai",
                        "content": (
                            "👋 Hey there! I'm your AI data analyst assistant.\n\n"
                            "Upload your CSV or Excel file, and I'll help you:\n"
                            "• Analyze trends and patterns\n"
                            "• Create beautiful visualizations\n"
                            "• Answer questions about your data\n"
                            "• Generate insights automatically\n\n"
                            "What would you like to explore today?"
                        ),
                        "visualization": None,
                        "time": datetime.now().strftime("%H:%M"),
                    }
                    chat_data[chat_id]["history"].append(welcome_msg)
                _persist_chat(chat_id)
        except Exception:
            pass
        return True
    except Exception as e:
        logger.warning(f"Failed to lazy-load chat {chat_id}: {e}")
        return False

def initialize_llm():
    """Initialize Gemini LLM"""
    google_api_key = os.getenv("GOOGLE_API_KEY")
    if not google_api_key:
        raise ValueError("Missing GOOGLE_API_KEY environment variable")

    if genai is None or ChatGoogleGenerativeAI is None:
        raise RuntimeError("LLM dependencies not installed. Please install langchain-google-genai and google-generativeai.")

    try:
        genai.configure(api_key=google_api_key)
        # Try a sequence of supported model ids for best compatibility with pinned versions
        model_candidates = [
            "gemini-1.5-pro",
            "gemini-pro",
            "gemini-1.5-flash",
        ]
        last_err: Exception | None = None
        llm = None
        for mid in model_candidates:
            try:
                llm = ChatGoogleGenerativeAI(
                    model=mid,
                    temperature=0.2,
                    max_output_tokens=2048,
                    google_api_key=google_api_key,
                )
                logger.info(f"✅ Gemini model initialized successfully: {mid}")
                break
            except Exception as e:
                last_err = e
                continue
        if llm is None:
            raise last_err or RuntimeError("Failed to initialize any supported Gemini model")
        logger.info("✅ Gemini model initialized successfully")
        return llm
    except Exception as e:
        logger.warning(f"Gemini initialization failed: {e}")
        raise

def initialize_chat_service():
    """Initialize the chat service on startup"""
    ensure_chroma_db()
    ensure_chat_dirs()
    _load_chats_from_disk()
    logger.info("Chat service initialized successfully")

def cleanup_chat_service():
    """Cleanup chat service on shutdown"""
    for chat_id in list(chat_data.keys()):
        try:
            if client is not None:
                client.delete_collection(chat_id)
        except Exception:
            pass
        del chat_data[chat_id]
    logger.info("Chat service cleaned up successfully")

# -------------------------------------------------------------
# Core Chat Functions
# -------------------------------------------------------------
def create_new_chat():
    """Create a new chat session"""
    chat_id = str(uuid.uuid4())
    chat_data[chat_id] = {
        "df": None,
        "agent": None,
        "history": [],
        "title": "New Chat",
        "file_name": None,
        "file_path": None,
        "created_at": datetime.now(),
        "vectorstore": None
    }
    # Add a persisted welcome message so chat isn't empty when revisited
    welcome_msg = {
        "type": "ai",
        "content": (
            "👋 Hey there! I'm your AI data analyst assistant.\n\n"
            "Upload your CSV or Excel file, and I'll help you:\n"
            "• Analyze trends and patterns\n"
            "• Answer questions about your data\n"
            "• Generate insights automatically\n\n"
            "What would you like to explore today?"
        ),
        "visualization": None,
        "time": datetime.now().strftime("%H:%M"),
    }
    chat_data[chat_id]["history"].append(welcome_msg)
    _persist_chat(chat_id)
    return chat_id

def _read_csv_robust(path: Path) -> pd.DataFrame:
    """Robust CSV reader for varied encodings and malformed lines."""
    encodings = ["utf-8", "utf-8-sig", "cp1252", "latin1", "iso-8859-1"]
    last_err: Exception | None = None
    for enc in encodings:
        try:
            return pd.read_csv(path, encoding=enc)
        except Exception as e:
            last_err = e
            continue
    # Try python engine and skip bad lines
    try:
        return pd.read_csv(path, encoding="utf-8", engine="python", on_bad_lines="skip")
    except Exception:
        pass
    # Final resort: replace undecodable bytes
    try:
        return pd.read_csv(path, encoding="utf-8", encoding_errors="replace")
    except Exception as e:
        raise last_err or e


async def upload_file_to_chat(file: UploadFile):
    """Upload and process a file; try to initialize LLM agent, but don't fail if unavailable."""
    chat_id = str(uuid.uuid4())
    file_content = await file.read()

    # Enforce a sane upload size (50MB) to avoid memory issues
    try:
        size_mb = len(file_content) / (1024 * 1024)
        if size_mb > 50:
            raise ValueError("File too large. Please upload a file under 50MB.")
    except Exception:
        # If length not available, continue; OS will guard
        pass

    # Step 1: Persist file to disk first, then read robustly
    ensure_chat_dirs()
    safe_name = f"{chat_id}_{os.path.basename(file.filename)}"
    out_path = CHAT_UPLOAD_DIR / safe_name
    try:
        with open(out_path, "wb") as fh:
            fh.write(file_content)
    except Exception as e:
        logger.warning(f"Failed to persist uploaded file: {e}")

    # Step 2: Load file into DataFrame using robust readers
    try:
        fname_l = (file.filename or "").lower()
        if fname_l.endswith(".csv"):
            df = _read_csv_robust(out_path)
        elif fname_l.endswith((".xls", ".xlsx")):
            try:
                df = pd.read_excel(out_path)
            except Exception:
                # Fallback engine-less attempt
                df = pd.read_excel(out_path)
        else:
            raise ValueError("Please upload a CSV or Excel file (.csv, .xlsx, .xls)")

        if df is None or df.empty:
            raise ValueError("Uploaded file is empty or unreadable. Please check the format/encoding.")
    except ValueError:
        # pass through known validation errors
        raise
    except Exception as e:
        logger.exception(f"Error reading uploaded file: {e}")
        raise ValueError("Failed to read the file. Try saving as UTF-8 CSV or a clean Excel file and upload again.")

    # Step 3: Best-effort LLM agent creation (non-fatal)
    agent = None
    try:
        if ChatGoogleGenerativeAI is not None and create_pandas_dataframe_agent is not None and AgentType is not None:
            llm = initialize_llm()  # may raise if key missing or deps unavailable
            sample_df = df.head(100)
            agent = create_pandas_dataframe_agent(
                llm=llm,
                df=sample_df,
                verbose=True,
                agent_type=AgentType.ZERO_SHOT_REACT_DESCRIPTION,
                handle_parsing_errors=True,
                max_iterations=5,
                early_stopping_method="generate"
            )
            logger.info("✅ Pandas DataFrame Agent created successfully")
        else:
            logger.info("LLM dependencies not installed; proceeding without agent")
    except Exception as e:
        logger.warning(f"Proceeding without LLM agent due to initialization error: {e}")

    # Step 4: Store chat session regardless of agent availability
    chat_data[chat_id] = {
        "df": df,
        "agent": agent,
        "history": [],
        "title": os.path.splitext(file.filename)[0][:60],
        "file_name": file.filename,
        "file_path": str(out_path) if out_path.exists() else None,
        "created_at": datetime.now(),
        "vectorstore": None
    }

    # Step 5: Prepare AI intro message
    shape = df.shape
    columns = df.columns.tolist()
    preview = df.head(5).to_string(index=False)
    agent_note = " (LLM not available; basic Q&A may be limited)" if agent is None else ""

    ai_msg = {
        "type": "ai",
        "content": (
            f"✅ File '{file.filename}' uploaded successfully!{agent_note}\n\n"
            f"📊 **Dataset Overview:**\n"
            f"• Rows: {shape[0]}\n"
            f"• Columns: {shape[1]}\n"
            f"• Column Names: {', '.join(columns)}\n\n"
            f"**First 5 rows preview:**\n```\n{preview}\n```\n\n"
            "💬 You can now ask questions about this data!"
        ),
        "visualization": None,
        "time": datetime.now().strftime("%H:%M")
    }

    chat_data[chat_id]["history"].append(ai_msg)
    _persist_chat(chat_id)
    logger.info(f"✅ Chat {chat_id} initialized with file {file.filename}")
    return chat_id, ai_msg

def get_all_chats():
    """Return summary list of all active chats"""
    chats = []
    for chat_id, data in chat_data.items():
        # Prefer stored title; else derive from file name; else from first user message; else fallback to date
        title = data.get("title")
        if not title:
            if data.get("file_name"):
                title = os.path.splitext(str(data.get("file_name")))[0]
            else:
                # find first user message as title seed
                history = data.get("history", [])
                user_first = next((m for m in history if isinstance(m, dict) and m.get("type") == "user" and m.get("content")), None)
                if user_first:
                    # Take first sentence/line up to 60 chars
                    raw = str(user_first.get("content", "")).strip()
                    # Split by common sentence delimiters
                    first_sentence = re.split(r"[\n\r\.!?]\s*", raw)[0]
                    title = first_sentence[:60] if first_sentence else raw[:60]
                else:
                    # Friendly fallback
                    title = f"Chat {data.get('created_at').strftime('%Y-%m-%d %H:%M') if data.get('created_at') else ''}"
        chats.append({
            "id": chat_id,
            "title": title or "New Chat",
            "timestamp": data["created_at"].isoformat(),
            "messages": len(data["history"])
        })
    return sorted(chats, key=lambda x: x["timestamp"], reverse=True)

def get_chat_history(chat_id: str):
    """Return full history for a given chat"""
    if chat_id not in chat_data:
        # Attempt to lazy-load from disk if not present in memory
        if not _load_chat_from_disk(chat_id):
            return None
    # If history is empty, synthesize a suitable first message and persist
    try:
        if not chat_data[chat_id]["history"]:
            df = chat_data[chat_id].get("df")
            fname = chat_data[chat_id].get("file_name")
            if df is not None and fname:
                shape = df.shape
                columns = df.columns.tolist()
                preview = df.head(5).to_string(index=False)
                ai_msg = {
                    "type": "ai",
                    "content": (
                        f"✅ File '{fname}' loaded.\n\n"
                        f"📊 **Dataset Overview:**\n"
                        f"• Rows: {shape[0]}\n"
                        f"• Columns: {shape[1]}\n"
                        f"• Column Names: {', '.join(columns)}\n\n"
                        f"**First 5 rows preview:**\n```\n{preview}\n```\n\n"
                        "💬 You can now ask questions about this data!"
                    ),
                    "visualization": None,
                    "time": datetime.now().strftime("%H:%M"),
                }
                chat_data[chat_id]["history"].append(ai_msg)
            else:
                welcome_msg = {
                    "type": "ai",
                    "content": (
                        "👋 Hey there! I'm your AI data analyst assistant.\n\n"
                        "Upload your CSV or Excel file, and I'll help you:\n"
                        "• Analyze trends and patterns\n"
                        "• Create beautiful visualizations\n"
                        "• Answer questions about your data\n"
                        "• Generate insights automatically\n\n"
                        "What would you like to explore today?"
                    ),
                    "visualization": None,
                    "time": datetime.now().strftime("%H:%M"),
                }
                chat_data[chat_id]["history"].append(welcome_msg)
            _persist_chat(chat_id)
    except Exception:
        pass
    return {
        "messages": chat_data[chat_id]["history"],
        "file_name": chat_data[chat_id]["file_name"]
    }

def process_chat_message(chat_id: str, message: str):
    """Process a chat message using the DataFrame agent with parsing error handling"""
    logger.info(f"💬 Processing query for chat {chat_id}: {message}")

    if chat_id not in chat_data:
        return {
            "type": "ai",
            "content": "❌ Chat not found. Please upload a dataset first.",
            "visualization": None,
            "time": datetime.now().strftime("%H:%M")
        }

    df = chat_data[chat_id]["df"]
    agent = chat_data[chat_id]["agent"]
    file_name = str(chat_data[chat_id].get("file_name") or "")
    if df is None or agent is None:
        # Continue: we can still answer many questions without the LLM agent
        pass

    # Add user message to history
    user_msg = {
        "type": "user",
        "content": message,
        "time": datetime.now().strftime("%H:%M")
    }
    chat_data[chat_id]["history"].append(user_msg)
    # If no explicit title yet (and no file backing), set from first user message
    try:
        if not chat_data[chat_id].get("file_name"):
            current_title = chat_data[chat_id].get("title")
            if not current_title or current_title.strip().lower() == "new chat":
                raw = str(message).strip()
                first_sentence = re.split(r"[\n\r\.!?]\s*", raw)[0]
                new_title = (first_sentence or raw)[:60]
                # Normalize whitespace
                new_title = re.sub(r"\s+", " ", new_title).strip()
                chat_data[chat_id]["title"] = new_title or "New Chat"
    except Exception:
        pass
    _persist_chat(chat_id)

    # --- Lightweight rule-based Q&A without LLM ---
    def _resolve_column(df: pd.DataFrame, phrase: str) -> str | None:
        cols = list(df.columns)
        if phrase in cols:
            return phrase
        # Try case-insensitive direct match
        for c in cols:
            if c.lower() == phrase.lower():
                return c
        # Try contains
        for c in cols:
            if phrase.lower() in c.lower():
                return c
        # Fuzzy match best candidate
        candidates = difflib.get_close_matches(phrase, cols, n=1, cutoff=0.6)
        return candidates[0] if candidates else None

    def _is_numeric_series(s: pd.Series) -> bool:
        return pd.api.types.is_numeric_dtype(s)

    def _numeric_cols(df: pd.DataFrame):
        return [c for c in df.columns if _is_numeric_series(df[c])]

    def _categorical_cols(df: pd.DataFrame):
        return [c for c in df.columns if (not _is_numeric_series(df[c]) and not pd.api.types.is_datetime64_any_dtype(df[c]) and not pd.api.types.is_bool_dtype(df[c]))]

    def _datetime_cols(df: pd.DataFrame):
        return [c for c in df.columns if pd.api.types.is_datetime64_any_dtype(df[c])]

    def _bool_cols(df: pd.DataFrame):
        return [c for c in df.columns if pd.api.types.is_bool_dtype(df[c])]

    def _find_best_numeric_column(df: pd.DataFrame, text: str) -> str | None:
        text_l = text.lower()
        nums = _numeric_cols(df)
        # First try direct contains
        for c in nums:
            if str(c).lower() in text_l:
                return c
        # Try fuzzy best match
        if nums:
            best = difflib.get_close_matches(text_l, [str(c).lower() for c in nums], n=1, cutoff=0.5)
            if best:
                # map back to original case
                for c in nums:
                    if str(c).lower() == best[0]:
                        return c
        return None

    def _match_entity(df: pd.DataFrame, entity_phrase: str):
        """Find rows matching the given entity.
        Supports patterns like 'id 2', 'id=2', 'employee id equals 2',
        and generic text across categorical columns.
        Returns (mask, matched_column) or (None, None).
        """
        # 1) Numeric match: '<col> <num>' or '<col>=<num>' or just '<num>' with id-like column
        def _parse_numeric_match(df: pd.DataFrame, phrase: str):
            p = phrase.strip()
            # '<col> = <num>' or '<col> <num>'
            m = re.search(r"^([a-zA-Z0-9_\-\s]+?)\s*(?:=|is|equals)?\s*([+-]?\d+(?:\.\d+)?)$", p)
            if m:
                col_p = m.group(1).strip()
                val_s = m.group(2)
                col = _resolve_column(df, col_p)
                if col and (pd.api.types.is_numeric_dtype(df[col]) or True):
                    try:
                        val = float(val_s)
                        ser = pd.to_numeric(df[col], errors='coerce')
                        mask = ser == val
                        if int(mask.sum()) > 0:
                            return mask, col
                    except Exception:
                        pass
            # Just a number -> use id-like column
            try:
                only_num = float(p)
                idc = _id_candidate(df)
                if idc and pd.api.types.is_numeric_dtype(df[idc]):
                    ser = pd.to_numeric(df[idc], errors='coerce')
                    mask = ser == only_num
                    if int(mask.sum()) > 0:
                        return mask, idc
            except Exception:
                pass
            return None, None

        mask, col = _parse_numeric_match(df, entity_phrase)
        if mask is not None:
            return mask, col

        # 2) Text match across categorical columns
        try:
            entity = str(entity_phrase).strip().lower()
        except Exception:
            entity = str(entity_phrase).lower()
        if not entity:
            return None, None

        cat_cols = _categorical_cols(df)
        best_col = None
        best_mask = None
        best_count = 0

        # Prefer exact equality matches
        for c in cat_cols:
            try:
                s = df[c].astype(str).str.lower()
            except Exception:
                continue
            mask_eq = s == entity
            cnt = int(mask_eq.sum())
            if cnt > best_count:
                best_col = c
                best_mask = mask_eq
                best_count = cnt

        # If no exact matches, try substring contains
        if best_count == 0:
            for c in cat_cols:
                try:
                    s = df[c].astype(str).str.lower()
                except Exception:
                    continue
                mask_ct = s.str.contains(re.escape(entity), na=False)
                cnt = int(mask_ct.sum())
                if cnt > best_count:
                    best_col = c
                    best_mask = mask_ct
                    best_count = cnt

        if best_count == 0 or best_mask is None or best_col is None:
            return None, None
        return best_mask, best_col

    def _candidate_name_columns(df: pd.DataFrame):
        """Return likely name-like columns ordered by confidence."""
        cats = _categorical_cols(df)
        scored = []
        for c in cats:
            cl = str(c).lower()
            score = 0
            if "name" in cl:
                score += 3
            if any(k in cl for k in ("employee", "emp")):
                score += 2
            if any(k in cl for k in ("person", "user", "customer", "client")):
                score += 1
            if score > 0:
                scored.append((score, c))
        # Highest score first
        scored.sort(key=lambda x: (-x[0], str(x[1])))
        return [c for _, c in scored]

    def _first_last_columns(df: pd.DataFrame):
        first = None
        last = None
        for c in _categorical_cols(df):
            cl = str(c).lower()
            if first is None and "first" in cl:
                first = c
            if last is None and "last" in cl:
                last = c
        return first, last

    def _id_candidate(df: pd.DataFrame):
        for c in df.columns:
            cl = str(c).lower()
            if "id" in cl or cl.endswith("_id"):
                return c
        return None

    def _format_row_names(rows: pd.DataFrame):
        # Combine first + last if available
        fcol, lcol = _first_last_columns(rows)
        names: list[str] = []
        if fcol is not None and lcol is not None and fcol in rows.columns and lcol in rows.columns:
            tmp = (rows[fcol].astype(str).str.strip() + " " + rows[lcol].astype(str).str.strip()).str.strip()
            names = [n for n in tmp.dropna().unique().tolist() if n]
            if names:
                return names
        # Else use a single best name-like column
        name_cols = _candidate_name_columns(rows)
        for c in name_cols:
            vals = [str(v).strip() for v in rows[c].dropna().astype(str).tolist() if str(v).strip()]
            if vals:
                return list(dict.fromkeys(vals))  # preserve order, dedupe
        # Else fall back to an id-like column
        idc = _id_candidate(rows)
        if idc and idc in rows.columns:
            vals = [str(v).strip() for v in rows[idc].dropna().astype(str).tolist() if str(v).strip()]
            if vals:
                return list(dict.fromkeys(vals))
        # Finally, use indices
        return [f"row {i}" for i in rows.index.tolist()]

    def _format_num(x) -> str:
        try:
            v = float(x)
            if abs(v) >= 1_000_000_000:
                return f"{v/1_000_000_000:.2f}B"
            if abs(v) >= 1_000_000:
                return f"{v/1_000_000:.2f}M"
            if abs(v) >= 1_000:
                return f"{v/1_000:.2f}K"
            if abs(v - int(v)) < 1e-9:
                return f"{int(v):,}"
            return f"{v:,.2f}"
        except Exception:
            return str(x)

    def _entity_noun(df: pd.DataFrame, file_name: str) -> str:
        cols_lower = [str(c).lower() for c in df.columns]
        fname = file_name.lower()
        mapping = [
            ("employee", "employees"), ("emp", "employees"),
            ("student", "students"), ("pupil", "students"),
            ("order", "orders"), ("transaction", "transactions"),
            ("invoice", "invoices"), ("receipt", "receipts"),
            ("customer", "customers"), ("client", "clients"), ("user", "users"),
            ("sale", "sales"), ("purchase", "purchases"), ("payment", "payments"), ("expense", "expenses"),
            ("ticket", "tickets"), ("issue", "issues"), ("case", "cases"), ("task", "tasks"),
            ("product", "products"), ("item", "items"), ("sku", "items"),
            ("vendor", "vendors"), ("supplier", "suppliers"),
            ("patient", "patients"), ("visit", "visits"), ("appointment", "appointments"),
            ("event", "events"), ("log", "logs"), ("audit", "audits"),
            ("lead", "leads"), ("opportunity", "opportunities"), ("application", "applications"), ("candidate", "candidates"),
            ("booking", "bookings"), ("reservation", "reservations"),
            ("record", "records"),
        ]
        for key, noun in mapping:
            if key in fname:
                return noun
        for key, noun in mapping:
            if any(key in c for c in cols_lower):
                return noun
        return "records"

    def _find_best_group_column(df: pd.DataFrame, phrase: str) -> str | None:
        """Resolve a likely categorical grouping column matching the phrase."""
        if not phrase:
            return None
        cols = list(df.columns)
        # Prefer categorical-like columns
        cat_cols = [c for c in cols if not pd.api.types.is_numeric_dtype(df[c])]
        # 1) Direct match among all columns
        for c in cols:
            if str(c).lower() == str(phrase).strip().lower():
                return c
        # 2) Contains match among categorical columns
        for c in cat_cols:
            if str(phrase).strip().lower() in str(c).lower():
                return c
        # 3) Fuzzy best among categorical columns
        if cat_cols:
            candidates = difflib.get_close_matches(str(phrase).strip().lower(), [str(c).lower() for c in cat_cols], n=1, cutoff=0.6)
            if candidates:
                low = candidates[0]
                for c in cat_cols:
                    if str(c).lower() == low:
                        return c
        # 4) Fallback: any column that contains the words like city/department/category/etc.
        keywords = ("city", "department", "dept", "category", "team", "group", "country", "region", "state", "segment", "market")
        for c in cat_cols:
            cl = str(c).lower()
            if any(k in cl for k in keywords):
                return c
        return None

    def _simple_answer(df: pd.DataFrame, q: str, file_name: str) -> str | None:
        text = q.strip().lower()

        # Normalize spacing
        text = re.sub(r"\s+", " ", text)
        # Trim common trailing punctuation
        text = text.strip(" ?!.")

        # Helper to normalize metric phrases (strip filler tails)
        def _normalize_phrase(p: str) -> str:
            p = p.strip().lower()
            p = re.sub(r"\s+", " ", p)
            # Remove trailing dataset/data/table references
            p = re.sub(r"\s+(in|of|from)\s+(the\s+)?(dataset|data|table)$", "", p)
            # Remove leading articles
            p = re.sub(r"^(the|a|an)\s+", "", p)
            return p.strip()

        # Quick typo normalizations for common phrases
        text = text.replace("toptal", "total").replace("iin", "in")

        # Rows AND Columns (shape) — answer precisely when both are requested
        if (
            (re.search(r"\brows?\b", text) and (re.search(r"\bcolumns?\b", text) or re.search(r"\bcols?\b", text)))
            or text in ("rows and columns", "total rows and columns", "rows columns", "row column", "row and column")
            or any(k in text for k in ("shape", "dimensions"))
            or re.search(r"how\s+many\s+rows\s+and\s+columns", text)
        ):
            return f"Rows: {df.shape[0]:,}, Columns: {df.shape[1]:,}"

        # Size (total cells)
        if re.search(r"\bsize\b", text) or "total cells" in text or "elements" in text:
            return f"Size (cells): {df.size:,} (Rows: {df.shape[0]:,} x Columns: {df.shape[1]:,})"

        # Missing/null values — handle early to avoid being captured by generic 'total <phrase>'
        if any(k in text for k in ("missing", "null", "na", "nan")):
            null_counts = df.isna().sum()
            total_null = int(null_counts.sum())
            total_cells = int(df.shape[0] * max(df.shape[1], 1))
            pct = (total_null / total_cells * 100) if total_cells else 0
            top = null_counts.sort_values(ascending=False).head(10)
            lines = [f"{col}: {int(cnt)}" for col, cnt in top.items() if cnt > 0]
            if not lines:
                return "No missing values detected."
            # Recognize requests like 'total null values'
            if any(k in text for k in ("total", "count", "how many", "number")) and not any(k in text for k in ("by", "per")):
                return f"Total missing values: {total_null} ({pct:.2f}% of all cells)."
            return (
                f"Missing values: {total_null} ({pct:.2f}% of all cells). Top columns:\n" + "\n".join(lines)
            )

        # Rows / records count
        count_words = ("how many", "count", "total", "no of", "number of")
        entity_words = (
            "rows", "records", "entries", "employees", "employee", "items", "people", "headcount", "emp", "emps",
            "transactions", "transaction", "orders", "sales", "lines"
        )
        if any(w in text for w in count_words) and any(e in text for e in entity_words):
            noun = _entity_noun(df, file_name)
            return f"The total number of {noun} is {df.shape[0]:,}."
        # Short questions like just "count" or "rows" or "headcount"
        if text in ("rows", "count", "total rows", "headcount", "employees", "employee"):
            noun = _entity_noun(df, file_name)
            return f"The total number of {noun} is {df.shape[0]:,}."
        # Phrases like "count of total employee"
        if re.search(r"count\s+of\s+(total\s+)?(employees?|emp|emps|records|rows|people|headcount)\b", text):
            noun = _entity_noun(df, file_name)
            return f"The total number of {noun} is {df.shape[0]:,}."

        # List columns
        if re.search(r"\b(columns?|fields?|features?)\b", text) and re.search(r"\bwhat|list|show\b", text):
            return "Columns: " + ", ".join(map(str, df.columns.tolist()))

        # Preview / head
        if re.search(r"\b(preview|head|first\s*\d*\s*rows?)\b", text):
            n = 5
            m = re.search(r"first\s*(\d+)\s*rows?", text)
            if m:
                try:
                    n = max(1, min(20, int(m.group(1))))
                except Exception:
                    n = 5
            return df.head(n).to_string(index=False)

        # Unique values of a column
        m = re.search(r"\b(unique|distinct)\s+values?\s+of\s+([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            col_phrase = m.group(2).strip()
            col = _resolve_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            vals = df[col].dropna().unique().tolist()
            sample = ", ".join(map(lambda v: str(v), vals[:20]))
            extra = f" (showing first {min(20, len(vals))} of {len(vals)})" if len(vals) > 20 else ""
            return f"Unique values of {col}: {sample}{extra}"

        # Value counts / distribution
        m = re.search(r"\b(value\s*counts|distribution|freq(uency)?)\s+of\s+([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            col_phrase = m.group(3).strip()
            col = _resolve_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            vc = df[col].value_counts(dropna=True).head(10)
            lines = [f"{str(idx)}: {int(cnt)}" for idx, cnt in vc.items()]
            return "Top values for {0}:\n".format(col) + "\n".join(lines)

        # Simple id lookup: "name of id 2" or "department for id=2"
        m = re.search(r"^(?:what is|tell me|give|show)?\s*(?:the\s+)?([a-zA-Z0-9_\-\s]+?)\s+(?:of|for)\s+(?:id\s*=?\s*)([+-]?\d+(?:\.\d+)?)$", text)
        if m:
            metric_phrase = m.group(1).strip()
            id_val = float(m.group(2))
            idc = _id_candidate(df) or _resolve_column(df, "id")
            metric_col = _resolve_column(df, metric_phrase)
            if not idc or metric_col is None:
                pass
            else:
                try:
                    ser_id = pd.to_numeric(df[idc], errors='coerce')
                    mask = ser_id == id_val
                    if int(mask.sum()) == 0:
                        return f"I couldn't find any rows with {idc}={int(id_val) if id_val.is_integer() else id_val}."
                    vals = df.loc[mask, metric_col].dropna().astype(str)
                    if len(vals) == 1:
                        return f"{metric_col} for {idc}={int(id_val) if id_val.is_integer() else id_val} is {vals.iloc[0]}"
                    sample = ", ".join(vals.unique().tolist()[:5])
                    return f"{metric_col} for {idc}={int(id_val) if id_val.is_integer() else id_val}: {sample}"
                except Exception:
                    pass

        # Department/category unique counts — e.g., 'total departments', 'number of dept', 'departments in dataset'
        dept_tokens = ("department", "departments", "dept", "division", "divisions", "team", "teams", "unit", "units", "group", "groups", "category", "categories", "function", "functions")
        if any(tok in text for tok in dept_tokens):
            # Find best matching column
            dept_col = None
            for cand in ("department", "dept", "division", "team", "unit", "group", "category", "function"):
                dept_col = _resolve_column(df, cand)
                if dept_col:
                    break
            if dept_col:
                # If explicit count intent
                if any(k in text for k in ("how many", "count", "number", "total", "no of", "unique", "distinct")) or text.strip() in ("department", "departments", "dept"):
                    try:
                        nuniq = int(df[dept_col].nunique(dropna=True))
                        # If they asked for unique/distinct, also list values (up to 20)
                        if any(k in text for k in ("unique", "distinct")) or text.strip() in ("department", "departments", "dept"):
                            vals = df[dept_col].dropna().astype(str).unique().tolist()
                            sample = ", ".join(vals[:20])
                            extra = f" (showing first {min(20, len(vals))} of {len(vals)})" if len(vals) > 20 else ""
                            return f"{dept_col}: {nuniq} unique values. {sample}{extra}"
                        return f"Number of unique {dept_col}: {nuniq}."
                    except Exception:
                        pass
                # Fallback: list unique values briefly
                vals = df[dept_col].dropna().astype(str).unique().tolist()
                sample = ", ".join(vals[:20])
                extra = f" (showing first {min(20, len(vals))} of {len(vals)})" if len(vals) > 20 else ""
                return f"Unique values of {dept_col}: {sample}{extra}"

        # sum / total of a column (with or without 'of')
        # Guard: if this is clearly a row count request (mentions count/rows/transactions etc.), skip this block
        if not (any(w in text for w in count_words) and any(e in text for e in entity_words)):
            m = re.search(r"\b(sum|total)\s+of\s+([a-zA-Z0-9_\-\s]+)$", text)
            if not m:
                m = re.search(r"\b(sum|total)\s+([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            col_phrase = _normalize_phrase(m.group(2))
            col = _resolve_column(df, col_phrase)
            if not col:
                # Try to infer numeric column directly from text
                col = _find_best_numeric_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            ser = pd.to_numeric(df[col], errors='coerce')
            if ser.notna().sum() == 0:
                return (
                    f"I couldn't identify numeric values for column '{col}'. "
                    f"If values include symbols or commas, please clean them or upload the cleaned file."
                )
            val = ser.sum()
            return f"Total {col} is {_format_num(val)}."

        # average / mean of a column (with or without 'of')
        m = re.search(r"\b(avg|average|mean)\s+of\s+([a-zA-Z0-9_\-\s]+)$", text)
        if not m:
            m = re.search(r"\b(avg|average|mean)\s+([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            col_phrase = _normalize_phrase(m.group(2))
            col = _resolve_column(df, col_phrase)
            if not col:
                col = _find_best_numeric_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            ser = pd.to_numeric(df[col], errors='coerce')
            if ser.notna().sum() == 0:
                return (
                    f"I couldn't identify numeric values for column '{col}'. "
                    f"If values include symbols or commas, please clean them or upload the cleaned file."
                )
            val = ser.mean()
            return f"Average {col} is {_format_num(val)}."

        # "who/name ... with max/min <metric>" -> return names tied to the extreme metric
        m = re.search(r"(?:who|what\s+is|which)\s+(?:the\s+)?(?:(?:[a-zA-Z\s]+\s+and\s+)?name\s+)?(?:of\s+)?(?:an?|the\s+)?(?:employee|person|user|record|row)?\s*(?:with|that\s+has|having)?\s*(?:the\s+)?(max(?:imum)?|highest|min(?:imum)?|lowest)\s+([a-zA-Z0-9_\-\s]+)$", text)
        flexible_extreme = False
        if not m:
            # Flexible fallback: detect extremum and metric anywhere if question mentions name/dept/employee
            if any(k in text for k in ("name", "employee", "emp", "person", "dept", "department")):
                m = re.search(r"(max(?:imum)?|highest|min(?:imum)?|lowest)\s+([a-zA-Z0-9_\-\s]+)", text)
                flexible_extreme = bool(m)
        if m:
            extremum = m.group(1)
            metric_phrase = m.group(2).strip()
            metric_col = _resolve_column(df, metric_phrase) or _find_best_numeric_column(df, metric_phrase)
            if not metric_col:
                # try guessing directly from text
                metric_col = _find_best_numeric_column(df, text)
            if not metric_col:
                return f"I couldn't find a numeric column for '{metric_phrase}'."
            if not _is_numeric_series(df[metric_col]):
                return f"Column '{metric_col}' is not numeric."
            ser = pd.to_numeric(df[metric_col], errors='coerce')
            try:
                if any(k in extremum for k in ("max", "highest")):
                    val = ser.max()
                else:
                    val = ser.min()
                mask = ser == val
                rows = df.loc[mask]
                names = _format_row_names(rows)
                names_preview = ", ".join(names[:5])
                more = f" and {len(names)-5} more" if len(names) > 5 else ""
                # Optionally include department if requested or available
                want_dept = any(k in text for k in ("dept", "department"))
                dept_col = None
                if want_dept:
                    for cand in ("department", "dept", "team", "division", "unit", "group"):
                        dept_col = _resolve_column(df, cand)
                        if dept_col:
                            break
                # If not explicitly requested but we have a clear department column, we can include it too
                if not dept_col:
                    for cand in ("department", "dept"):
                        dept_col = _resolve_column(df, cand)
                        if dept_col:
                            break
                label = "maximum" if any(k in extremum for k in ("max", "highest")) else "minimum"
                if dept_col and dept_col in rows.columns:
                    dept_vals = [str(v).strip() for v in rows[dept_col].dropna().astype(str).unique().tolist() if str(v).strip()]
                    dept_preview = ", ".join(dept_vals[:5])
                    dept_more = f" and {len(dept_vals)-5} more" if len(dept_vals) > 5 else ""
                    if len(names) == 1 and len(dept_vals) <= 1:
                        return f"{names_preview} from {dept_preview} {'has' if len(names)==1 else 'have'} the {label} {metric_col} at {_format_num(val)}."
                    else:
                        return f"{names_preview}{more} from Departments {dept_preview}{dept_more} {'has' if len(names)==1 else 'have'} the {label} {metric_col} at {_format_num(val)}."
                else:
                    return f"{names_preview}{more} {'has' if len(names)==1 else 'have'} the {label} {metric_col} at {_format_num(val)}."
            except Exception:
                return f"Couldn't compute the {extremum} for {metric_col}."

        # "which <group> has (max|min|highest|lowest) <metric>" => group by and report the winning group
        m = re.search(r"^(?:which|what)\s+([a-zA-Z0-9_\-\s]+?)\s+has\s+(?:the\s+)?(max(?:imum)?|highest|min(?:imum)?|lowest)\s+([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            group_phrase = m.group(1).strip()
            extremum = m.group(2).lower()
            metric_phrase = m.group(3).strip()
            group_col = _resolve_column(df, group_phrase) or _find_best_group_column(df, group_phrase)
            metric_col = _resolve_column(df, metric_phrase) or _find_best_numeric_column(df, metric_phrase) or _find_best_numeric_column(df, text)
            if not group_col:
                return f"I couldn't find a grouping column matching '{group_phrase}'."
            if not metric_col:
                return (
                    f"I couldn't identify a numeric column for '{metric_phrase}'. "
                    f"If values are stored as text (e.g., '$1,234' or '1,234'), try removing symbols/commas and re-upload."
                )
            try:
                ser = pd.to_numeric(df[metric_col], errors='coerce')
                if ser.notna().sum() == 0:
                    return (
                        f"The column '{metric_col}' couldn't be interpreted as numeric. "
                        f"Please ensure values are numbers (no currency symbols or thousands separators)."
                    )
                # Default aggregator: sum across the group (typical interpretation for sales/revenue-style questions)
                grouped = ser.groupby(df[group_col]).sum()
                grouped = grouped.dropna()
                if grouped.empty:
                    return "I couldn't compute that aggregation due to insufficient valid data."
                if any(k in extremum for k in ("max", "highest")):
                    val = grouped.max()
                    winners = grouped[grouped == val].index.tolist()
                    label = "maximum"
                else:
                    val = grouped.min()
                    winners = grouped[grouped == val].index.tolist()
                    label = "minimum"
                # Prepare readable response
                winner_preview = ", ".join(map(str, winners[:3]))
                more = f" and {len(winners)-3} more" if len(winners) > 3 else ""
                return f"{winner_preview}{more} {'has' if len(winners)==1 else 'have'} the {label} total {metric_col} at {_format_num(val)}."
            except Exception:
                return "I couldn't compute the requested grouped aggregation."

        # max / min (with or without 'of' and with trailing context)
        if any(k in text for k in ("max", "maximum", "highest", "min", "minimum", "lowest")):
            # Try to pull a column name from the text
            # Prefer numeric columns
            target_col = None
            # Look for explicit 'of <col>' first
            m = re.search(r"\b(?:of|for)\s+([a-zA-Z0-9_\-\s]+)", text)
            if m:
                col_phrase = _normalize_phrase(m.group(1))
                # If phrase like 'price per unit of item', first try resolving the metric; if not, drop trailing 'of item'
                target_col = _resolve_column(df, col_phrase) or _find_best_numeric_column(df, col_phrase)
                if not target_col:
                    col_phrase2 = re.sub(r"\s+of\s+[a-zA-Z0-9_\-\s]+$", "", col_phrase).strip()
                    if col_phrase2 and col_phrase2 != col_phrase:
                        target_col = _resolve_column(df, col_phrase2) or _find_best_numeric_column(df, col_phrase2)
            # If still not found, guess by best numeric column mentioned in text
            if not target_col:
                target_col = _find_best_numeric_column(df, text)
            if target_col:
                # Try numeric coercion regardless of original dtype
                series = pd.to_numeric(df[target_col], errors='coerce')
                try:
                    if series.notna().sum() == 0:
                        return (
                            f"I couldn't interpret values in '{target_col}' as numeric. "
                            f"If the column contains text like '$1,234', try removing symbols/commas and re-upload."
                        )
                    if any(k in text for k in ("max", "maximum", "highest")):
                        val = series.max()
                        return f"Maximum {target_col} is {_format_num(val)}."
                    if any(k in text for k in ("min", "minimum", "lowest")):
                        val = series.min()
                        return f"Minimum {target_col} is {_format_num(val)}."
                except Exception:
                    return f"Couldn't compute statistic for {target_col}."

        # median / std of a column
        m = re.search(r"\b(median)\s+(?:of\s+)?([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            col_phrase = m.group(2).strip()
            col = _resolve_column(df, col_phrase) or _find_best_numeric_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            if not _is_numeric_series(df[col]):
                return f"Column '{col}' is not numeric; cannot compute median."
            val = pd.to_numeric(df[col], errors='coerce').median()
            return f"Median {col} is {_format_num(val)}."

        m = re.search(r"\b(std|standard\s*dev(?:iation)?)\s+(?:of\s+)?([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            col_phrase = m.group(2).strip()
            col = _resolve_column(df, col_phrase) or _find_best_numeric_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            if not _is_numeric_series(df[col]):
                return f"Column '{col}' is not numeric; cannot compute standard deviation."
            val = pd.to_numeric(df[col], errors='coerce').std()
            return f"Standard deviation of {col} is {_format_num(val)}."

        # top N categories by count
        m = re.search(r"\btop\s*(\d+)\s+([a-zA-Z0-9_\-\s]+)\s+by\s+count\b", text)
        if m:
            n = int(m.group(1))
            col_phrase = m.group(2).strip()
            col = _resolve_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            vc = df[col].value_counts().head(max(1, min(20, n)))
            lines = [f"{str(idx)}: {int(cnt)}" for idx, cnt in vc.items()]
            return f"Top {len(lines)} {col} by count:\n" + "\n".join(lines)

        # top N rows by a numeric column
        m = re.search(r"\btop\s*(\d+)\s+rows?\s+by\s+([a-zA-Z0-9_\-\s]+)\b", text)
        if m:
            n = int(m.group(1))
            col_phrase = m.group(2).strip()
            col = _resolve_column(df, col_phrase) or _find_best_numeric_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            if not _is_numeric_series(df[col]):
                return f"Column '{col}' is not numeric; cannot rank rows."
            n = max(1, min(20, n))
            try:
                top_rows = df.nlargest(n, col)[[col]].reset_index()
                lines = [f"index {int(r['index'])}: {_format_num(r[col])}" for _, r in top_rows.iterrows()]
                return f"Top {n} rows by {col}:\n" + "\n".join(lines)
            except Exception:
                return f"Couldn't compute top rows by {col}."

        # correlation between two columns
        m = re.search(r"\bcorrel(?:ation)?\s+(?:between|of)\s+([a-zA-Z0-9_\-\s]+)\s+(?:and|&)\s+([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            c1_phrase = m.group(1).strip()
            c2_phrase = m.group(2).strip()
            c1 = _resolve_column(df, c1_phrase) or _find_best_numeric_column(df, c1_phrase)
            c2 = _resolve_column(df, c2_phrase) or _find_best_numeric_column(df, c2_phrase)
            if not c1 or not c2:
                return "I couldn't resolve both columns for correlation."
            if not (_is_numeric_series(df[c1]) and _is_numeric_series(df[c2])):
                return "Both columns must be numeric to compute correlation."
            corr = pd.to_numeric(df[c1], errors='coerce').corr(pd.to_numeric(df[c2], errors='coerce'))
            if pd.isna(corr):
                return "Correlation could not be computed (insufficient numeric data)."
            return f"Correlation between {c1} and {c2} is {corr:.3f}."

        # dataset fields summary
        if ("fields" in text or "columns" in text) and any(k in text for k in ("total", "how many", "count", "number")):
            nums = _numeric_cols(df)
            cats = _categorical_cols(df)
            dts = _datetime_cols(df)
            bls = _bool_cols(df)
            return (
                f"Columns: {df.shape[1]} (numeric: {len(nums)}, categorical: {len(cats)}, datetime: {len(dts)}, boolean: {len(bls)}).\n"
                f"Numeric: {', '.join(map(str, nums[:15]))}{'...' if len(nums)>15 else ''}\n"
                f"Categorical: {', '.join(map(str, cats[:15]))}{'...' if len(cats)>15 else ''}"
            )

        # missing/null values summary
        if any(k in text for k in ("missing", "null", "na", "nan")):
            null_counts = df.isna().sum()
            total_null = int(null_counts.sum())
            total_cells = int(df.shape[0] * max(df.shape[1], 1))
            pct = (total_null / total_cells * 100) if total_cells else 0
            top = null_counts.sort_values(ascending=False).head(10)
            lines = [f"{col}: {int(cnt)}" for col, cnt in top.items() if cnt > 0]
            if not lines:
                return "No missing values detected."
            return (
                f"Missing values: {total_null} ({pct:.2f}% of all cells). Top columns:\n" + "\n".join(lines)
            )

        # dataset describe / summary -> return a table visualization using pandas describe()
        if any(k in text for k in ("describe", "summary", "summarize", "summarise", "overview")) and not any(k in text for k in ("of", "between")):
            nums = _numeric_cols(df)
            cats = _categorical_cols(df)
            if nums:
                # Limit number of columns for readability
                max_cols = 8
                use_cols = nums[:max_cols]
                desc_df = df[use_cols].apply(pd.to_numeric, errors='coerce').describe()
                # Build table visualization: headers = [stat] + columns
                headers = ["stat"] + [str(c) for c in use_cols]
                rows = []
                for stat_name in desc_df.index.tolist():
                    row = [str(stat_name)]
                    for c in use_cols:
                        val = desc_df.at[stat_name, c]
                        try:
                            row.append(_format_num(val))
                        except Exception:
                            row.append(str(val))
                    rows.append(row)
                content = (
                    f"Dataset summary (numeric). Rows: {df.shape[0]:,}, Columns: {df.shape[1]:,}. "
                    f"Numeric: {len(nums)}, Categorical: {len(cats)}."
                    + (" Showing first " + str(max_cols) + " numeric columns." if len(nums) > max_cols else "")
                )
                return {
                    "content": content,
                    "visualization": {
                        "type": "table",
                        "data": {"headers": headers, "rows": rows}
                    }
                }
            else:
                return (
                    f"Rows: {df.shape[0]:,}, Columns: {df.shape[1]:,}. No numeric columns detected. "
                    f"Categorical columns: {', '.join(map(str, cats[:20]))}{'...' if len(cats) > 20 else ''}."
                )

        # info / dtypes
        if any(k in text for k in ("info", "dtypes", "data types", "types")) and not any(k in text for k in ("of",)):
            try:
                import sys
                buf = io.StringIO()
                df.info(buf=buf)
                info_str = buf.getvalue()
                # include null counts briefly
                null_counts = df.isna().sum()
                top = null_counts[null_counts > 0].sort_values(ascending=False).head(10)
                null_line = "\nNo missing values detected." if top.empty else ("\nTop missing columns:\n" + "\n".join([f"{c}: {int(v)}" for c, v in top.items()]))
                return info_str + null_line
            except Exception:
                dtypes = df.dtypes.astype(str).to_dict()
                pairs = [f"{k}: {v}" for k, v in dtypes.items()]
                return "Column types:\n" + "\n".join(pairs)

        # duplicates
        if any(k in text for k in ("duplicate", "duplicates", "duplicated")):
            try:
                dup_mask = df.duplicated()
                dup_count = int(dup_mask.sum())
                if any(k in text for k in ("list", "show", "which")):
                    n = 10
                    m = re.search(r"top\s*(\d+)", text)
                    if m:
                        try:
                            n = max(1, min(50, int(m.group(1))))
                        except Exception:
                            n = 10
                    rows = df.loc[df.duplicated(keep=False)].head(n)
                    if rows.empty:
                        return "No duplicate rows found."
                    return f"Duplicate rows (showing {len(rows)}):\n" + rows.to_string(index=False)
                else:
                    return f"Duplicate rows: {dup_count}"
            except Exception:
                return "Couldn't compute duplicates."

        # stats of a specific column
        m = re.search(r"\b(stats|statistics|describe|summary)\s+(?:of\s+)?([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            col_phrase = m.group(2).strip()
            col = _resolve_column(df, col_phrase) or _find_best_numeric_column(df, col_phrase)
            if not col:
                return f"I couldn't find a column matching '{col_phrase}'."
            series = pd.to_numeric(df[col], errors='coerce') if _is_numeric_series(df[col]) else df[col]
            try:
                if _is_numeric_series(df[col]):
                    d = series.describe()
                    return (
                        f"Stats for {col}: count={int(d['count'])}, mean={_format_num(d['mean'])}, std={_format_num(d['std'])}, "
                        f"min={_format_num(d['min'])}, 25%={_format_num(d['25%'])}, 50%={_format_num(d['50%'])}, 75%={_format_num(d['75%'])}, max={_format_num(d['max'])}."
                    )
                else:
                    vc = series.value_counts().head(10)
                    lines = [f"{str(idx)}: {int(cnt)}" for idx, cnt in vc.items()]
                    return f"Top values for {col}:\n" + "\n".join(lines)
            except Exception:
                return f"Couldn't compute statistics for {col}."

        # --- value lookup: "<metric> of <entity>" or "<metric> for <entity>" ---
        # Example: "salary of sumit", "revenue for acme corp", "max salary for sumit"
        m = re.search(r"^(?:what is|tell me|give|show)?\s*(?:the\s+)?([a-zA-Z0-9_\-\s]+?)\s+(?:of|for)\s+([a-zA-Z0-9_\-\s=]+)$", text)
        if m:
            metric_phrase = m.group(1).strip()
            entity_phrase = m.group(2).strip()

            # Determine aggregation if requested explicitly in metric phrase
            agg: str | None = None
            for key, tag in (("average", "avg"), ("avg", "avg"), ("mean", "avg"), ("sum", "sum"), ("total", "sum"), ("max", "max"), ("min", "min")):
                if key in metric_phrase:
                    agg = tag
                    metric_phrase = metric_phrase.replace(key, "").strip()
            # Resolve metric column (prefer numeric)
            metric_col = _resolve_column(df, metric_phrase) or _find_best_numeric_column(df, metric_phrase)
            if not metric_col:
                # If user asked for count, respond with count of matching rows
                if any(k in metric_phrase for k in ("count", "no", "number")):
                    # Build entity match
                    mask, match_col = _match_entity(df, entity_phrase)
                    if mask is None:
                        return f"I couldn't find any rows matching '{entity_phrase}'."
                    cnt = int(mask.sum())
                    return f"Count of rows where {match_col} is '{entity_phrase}' is {cnt}."
                return f"I couldn't find a column matching '{metric_phrase}'."

            # Build entity filter across likely categorical columns
            mask, match_col = _match_entity(df, entity_phrase)
            if mask is None or mask.sum() == 0:
                return f"I couldn't find any rows matching '{entity_phrase}'."

            sub = df.loc[mask]
            series = pd.to_numeric(sub[metric_col], errors='coerce') if _is_numeric_series(df[metric_col]) else sub[metric_col]
            if _is_numeric_series(df[metric_col]):
                if agg == "avg":
                    val = series.mean()
                    return f"Average {metric_col} for {match_col}='{entity_phrase}' is {_format_num(val)}."
                if agg == "sum":
                    val = series.sum()
                    return f"Total {metric_col} for {match_col}='{entity_phrase}' is {_format_num(val)}."
                if agg == "max":
                    val = series.max()
                    return f"Maximum {metric_col} for {match_col}='{entity_phrase}' is {_format_num(val)}."
                if agg == "min":
                    val = series.min()
                    return f"Minimum {metric_col} for {match_col}='{entity_phrase}' is {_format_num(val)}."
                # No aggregation explicitly requested
                if len(series) == 1:
                    return f"{metric_col} for {match_col}='{entity_phrase}' is {_format_num(series.iloc[0])}."
                else:
                    # Default to sum for multiple rows
                    val = series.sum()
                    return f"Total {metric_col} for {match_col}='{entity_phrase}' ({len(series)} rows) is {_format_num(val)}."
            else:
                # Non-numeric metric
                vals = series.dropna().astype(str)
                if len(vals) == 1:
                    return f"{metric_col} for {match_col}='{entity_phrase}' is {vals.iloc[0]}"
                sample = ", ".join(vals.unique().tolist()[:5])
                return f"{metric_col} for {match_col}='{entity_phrase}': {sample}"

        # group-by aggregation: <op> of <col> by <group>
        m = re.search(r"\b(sum|total|avg|average|mean|max|minimum|min|count)\s+of\s+([a-zA-Z0-9_\-\s]+)\s+(?:by|per)\s+([a-zA-Z0-9_\-\s]+)$", text)
        if m:
            op = m.group(1).lower()
            col_phrase = m.group(2).strip()
            grp_phrase = m.group(3).strip()
            col = _resolve_column(df, col_phrase) or _find_best_numeric_column(df, col_phrase)
            grp = _resolve_column(df, grp_phrase)
            if not col or not grp:
                return "I couldn't resolve both the value column and the group column."
            if op in ("sum", "total"):
                ser = pd.to_numeric(df[col], errors='coerce')
                out = ser.groupby(df[grp]).sum().sort_values(ascending=False).head(10)
            elif op in ("avg", "average", "mean"):
                ser = pd.to_numeric(df[col], errors='coerce')
                out = ser.groupby(df[grp]).mean().sort_values(ascending=False).head(10)
            elif op in ("max", "minimum", "min"):
                ser = pd.to_numeric(df[col], errors='coerce')
                if op == "max":
                    out = ser.groupby(df[grp]).max().sort_values(ascending=False).head(10)
                else:
                    out = ser.groupby(df[grp]).min().sort_values().head(10)
            elif op == "count":
                out = df.groupby(grp)[col].count().sort_values(ascending=False).head(10)
            else:
                return "Unsupported aggregation."
            lines = [f"{str(idx)}: {_format_num(val)}" for idx, val in out.items()]
            return f"{op.capitalize()} of {col} by {grp} (top {len(lines)}):\n" + "\n".join(lines)

        return None

        # default suggestions
        if any(k in text for k in ("help", "what can you do")):
            return (
                "You can ask things like:\n"
                "• How many rows\n"
                "• List columns\n"
                "• Sum of salary\n"
                "• Average of age\n"
                "• Unique values of department\n"
                "• Value counts of city\n"
                "• Preview first 10 rows\n"
            )
        return None

    content = None
    viz = None
    # Prefer lightweight answers first if agent is not available
    simple = _simple_answer(df, message, file_name)
    if simple:
        if isinstance(simple, dict):
            content = simple.get("content", "")
            viz = simple.get("visualization")
        else:
            content = simple
    elif agent is not None:
        # Try LLM agent
        try:
            response = agent.run(message)
            content = str(response).strip()
        except ValueError as ve:
            logger.warning(f"Parsing error occurred while answering; retrying once...")
            try:
                response = agent.run(message)
                content = str(response).strip()
            except Exception as e:
                logger.exception("Retry failed during LLM agent run")
                # Friendly fallback without exposing raw error
                content = _simple_answer(df, message, file_name) or (
                    "I couldn't process that question right now. Try rephrasing or ask about columns, for example: "
                    "'List columns', 'Sum of <column>', 'Average of <column>', 'Unique values of <column>'."
                )
        except Exception as e:
            logger.exception("❌ Error during LLM agent processing")
            # Friendly fallback without exposing raw error
            content = _simple_answer(df, message, file_name) or (
                "I couldn't process that question right now. Try rephrasing or ask about columns, for example: "
                "'List columns', 'Sum of <column>', 'Average of <column>', 'Unique values of <column>'."
            )
    else:
        # No agent; fallback
        content = _simple_answer(df, message, file_name) or (
            "I couldn't answer that directly. Available columns: "
            + ", ".join(map(str, df.columns.tolist()))
            + ". Try: 'List columns', 'Sum of <column>', 'Average of <column>', 'Top 5 rows by <numeric column>', 'Unique values of <column>'."
        )

    ai_msg = {
        "type": "ai",
        "content": content,
        "visualization": viz,
        "time": datetime.now().strftime("%H:%M")
    }

    chat_data[chat_id]["history"].append(ai_msg)
    _persist_chat(chat_id)
    return ai_msg

def delete_chat(chat_id: str):
    """Delete a specific chat"""
    if chat_id in chat_data:
        try:
            if client is not None:
                client.delete_collection(chat_id)
        except Exception:
            pass
        del chat_data[chat_id]
        # Remove persisted files and metadata
        try:
            meta_path = _chat_meta_path(chat_id)
            if meta_path.exists():
                meta_path.unlink()
        except Exception:
            pass
        try:
            # Attempt to remove uploaded file if it belongs to this chat
            # We don't delete entire upload dir to avoid removing other chats
            # File path stored in record
            fp = None
            try:
                fp = chat_data.get(chat_id, {}).get("file_path")  # already deleted above; safe guard
            except Exception:
                fp = None
            if fp and os.path.exists(fp):
                os.remove(fp)
        except Exception:
            pass
        logger.info(f"🗑️ Deleted chat: {chat_id}")
        return True
    return False

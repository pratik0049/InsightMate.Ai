import sys
from pathlib import Path

# Ensure server dir on path
_THIS_DIR = Path(__file__).resolve().parent
_SERVER_DIR = _THIS_DIR
if str(_SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(_SERVER_DIR))

from app.database import init_db, SessionLocal
from app.services.auth_service import AuthService


def main():
    init_db()
    session = SessionLocal()
    try:
        user = AuthService.register_user(
            session,
            full_name="Test User",
            email="test@example.com",
            password="Password123!",
        )
        print({
            "email": user.email,
            "full_name": user.full_name,
            "is_active": user.is_active,
            "created_at": str(user.created_at),
        })
    except Exception as e:
        print("ERROR:", type(e).__name__, str(e))
        raise
    finally:
        session.close()


if __name__ == "__main__":
    main()

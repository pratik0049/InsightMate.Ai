from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.models.user_model import User, pwd_context
from app.schemas.auth_schemas import TokenData
from app.database import get_db
import os

# JWT Configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "your-secret-key-change-this-in-production-very-important-keep-it-safe")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30 * 24  # 30 days

security = HTTPBearer()

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Create JWT access token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    """Verify JWT token and return email"""
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        token_data = TokenData(email=email)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return token_data.email

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """Get current authenticated user"""
    email = verify_token(credentials)
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    return user

class AuthService:
    @staticmethod
    def register_user(db: Session, full_name: str, email: str, password: str) -> User:
        """Register a new user"""
        # Normalize inputs
        email_norm = (email or "").strip().lower()
        full_name_norm = (full_name or "").strip()

        # Check if user already exists
        existing_user = db.query(User).filter(User.email == email_norm).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create new user
        hashed_password = User.hash_password(password)
        new_user = User(
            email=email_norm,
            full_name=full_name_norm,
            hashed_password=hashed_password
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user
    
    @staticmethod
    def login_user(db: Session, email: str, password: str) -> User:
        """Authenticate user and return user object if valid"""
        email_input = (email or "").strip()
        email_norm = email_input.lower()
        user = db.query(User).filter(User.email == email_norm).first()
        # Backward-compat: if not found, try original-cased email
        if not user and email_input:
            user = db.query(User).filter(User.email == email_input).first()
            # If found with different case, migrate to lowercase for consistency
            if user and user.email != email_norm:
                user.email = email_norm
                db.add(user)
                db.commit()
                db.refresh(user)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        # Verify password (supports legacy schemes via CryptContext)
        if not user.verify_password(password):
            # Fallback: if a legacy record mistakenly stored plain text, migrate it
            try:
                if user.hashed_password == password:
                    user.hashed_password = User.hash_password(password)
                    db.add(user)
                    db.commit()
                    db.refresh(user)
                else:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid email or password"
                    )
            except Exception:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid email or password"
                )
        
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is disabled"
            )
        
        # Auto-upgrade weak/legacy hashes to current policy
        try:
            if pwd_context.needs_update(user.hashed_password):
                user.hashed_password = User.hash_password(password)
                db.add(user)
                db.commit()
                db.refresh(user)
        except Exception:
            # Non-fatal if upgrade fails
            pass

        return user

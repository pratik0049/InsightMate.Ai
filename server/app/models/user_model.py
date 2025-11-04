from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base
from passlib.context import CryptContext

Base = declarative_base()

# Password hashing
# Support verifying legacy bcrypt hashes while preferring pbkdf2_sha256 for new hashes
# This makes login succeed for previously registered users even if hashing scheme changed.
pwd_context = CryptContext(schemes=["pbkdf2_sha256", "bcrypt"], deprecated="auto")

class User(Base):
    __tablename__ = "users"
    
    email = Column(String, primary_key=True, unique=True, index=True)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def verify_password(self, plain_password: str) -> bool:
        """Verify if provided password matches hashed password"""
        return pwd_context.verify(plain_password, self.hashed_password)
    
    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a plain password"""
        # Always hash using the preferred scheme (first in the list): pbkdf2_sha256
        return pwd_context.hash(password)

    @staticmethod
    def needs_rehash(hashed_password: str) -> bool:
        """Check if a stored hash should be upgraded to the current policy"""
        try:
            return pwd_context.needs_update(hashed_password)
        except Exception:
            # If the format is unknown (e.g., plain text), force rehash
            return True
    
    def to_dict(self):
        return {
            "email": self.email,
            "full_name": self.full_name,
            "is_active": self.is_active,
            "is_verified": self.is_verified,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

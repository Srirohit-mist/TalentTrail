"""
TalentTrail Security & Authentication Core
Provides JWT token creation/verification, password hashing, input sanitization,
and request rate limiting.
"""

import time
import re
import html
import hashlib
from datetime import datetime, timedelta
from typing import Optional, Dict, Tuple, Any
from jose import jwt, JWTError

# Security Configuration
SECRET_KEY = "talenttrail-super-secret-jwt-key-production-ready-2026"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 Hours
SALT_KEY = "talenttrail_salt_2026"

# In-memory rate limiting tracker: ip -> list of timestamps
_RATE_LIMIT_BUCKETS: Dict[str, list] = {}
RATE_LIMIT_MAX_REQUESTS = 60  # per minute
RATE_LIMIT_WINDOW_SECONDS = 60


def hash_password(password: str) -> str:
    """Hashes password with cryptographic SHA-256 and salt."""
    salted = f"{SALT_KEY}:{password}".encode("utf-8")
    return hashlib.sha256(salted).hexdigest()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plain password against the stored hash."""
    return hash_password(plain_password) == hashed_password


def validate_password_strength(password: str) -> Tuple[bool, str]:
    """
    Validates password strength criteria:
    - At least 6 characters
    - Must not be entirely numeric or blank
    """
    if not password or len(password.strip()) < 6:
        return False, "Password must be at least 6 characters long."
    if password.isdigit():
        return False, "Password cannot consist solely of digits."
    return True, "Password meets security requirements."


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Creates an encoded JWT access token with an expiration claim."""
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "iat": datetime.utcnow()})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Decodes and validates a JWT access token."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


def sanitize_input(text: Optional[str]) -> str:
    """Sanitizes user input by escaping HTML tags and stripping control chars."""
    if not text:
        return ""
    # Strip dangerous HTML/script tags and escape entities
    cleaned = re.sub(r"<script.*?>.*?</script>", "", str(text), flags=re.DOTALL | re.IGNORECASE)
    cleaned = html.escape(cleaned.strip())
    return cleaned


def check_rate_limit(client_id: str, max_requests: int = RATE_LIMIT_MAX_REQUESTS, window: int = RATE_LIMIT_WINDOW_SECONDS) -> bool:
    """
    In-memory rate limiter using sliding timestamp window.
    Returns True if request is allowed, False if exceeded.
    """
    now = time.time()
    timestamps = _RATE_LIMIT_BUCKETS.setdefault(client_id, [])
    # Filter out timestamps older than the window
    valid_timestamps = [t for t in timestamps if now - t < window]
    _RATE_LIMIT_BUCKETS[client_id] = valid_timestamps

    if len(valid_timestamps) >= max_requests:
        return False
    valid_timestamps.append(now)
    return True

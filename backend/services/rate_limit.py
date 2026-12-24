"""Shared, database-backed request limits for expensive public operations."""

import hashlib
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from pymongo import ReturnDocument

from database.db import get_database


def enforce_rate_limit(scope: str, subject: str, limit: int, window_minutes: int) -> None:
    now = datetime.now(timezone.utc)
    minute = (now.minute // window_minutes) * window_minutes if window_minutes <= 60 else 0
    bucket = now.replace(minute=minute, second=0, microsecond=0)
    if window_minutes > 60:
        bucket = now.replace(hour=0, minute=0, second=0, microsecond=0)
    key = hashlib.sha256(f"{scope}:{subject}:{bucket.isoformat()}".encode()).hexdigest()
    result = get_database().request_limits.find_one_and_update(
        {"_id": key},
        {"$inc": {"count": 1},
         "$setOnInsert": {"expires_at": bucket + timedelta(minutes=window_minutes)}},
        upsert=True, return_document=ReturnDocument.AFTER,
    )
    if result["count"] > limit:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")

"""MongoDB connection and indexes. Production never falls back to a local file."""

import os
from functools import lru_cache

from fastapi import HTTPException
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.errors import PyMongoError


@lru_cache(maxsize=1)
def get_database():
    url = os.getenv("MONGO_URL")
    if not url:
        raise RuntimeError("MONGO_URL must be configured")
    client = MongoClient(url, serverSelectionTimeoutMS=5000)
    return client[os.getenv("MONGO_DB", "datapilot")]


def ping_database() -> None:
    try:
        get_database().client.admin.command("ping")
    except (PyMongoError, RuntimeError) as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc


def ensure_indexes() -> None:
    db = get_database()
    db.client.admin.command("ping")
    db.users.create_index([("email", ASCENDING)], unique=True)
    db.users.create_index([("google_sub", ASCENDING)], unique=True, sparse=True)
    db.analyses.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
    db.analyses.create_index([("legacy_key", ASCENDING)], unique=True, sparse=True)
    db.login_attempts.create_index("expires_at", expireAfterSeconds=0)
    db.sessions.create_index("expires_at", expireAfterSeconds=0)
    db.sessions.create_index("owner_id")
    db.request_limits.create_index("expires_at", expireAfterSeconds=0)


def users_collection():
    return get_database().users


def analyses_collection():
    return get_database().analyses

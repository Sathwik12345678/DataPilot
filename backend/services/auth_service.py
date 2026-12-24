"""Password, Google identity, and short lived application sessions."""

import os
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from bson import ObjectId
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from passlib.context import CryptContext
from pymongo.errors import DuplicateKeyError

from database.db import get_database, users_collection

password_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
bearer = HTTPBearer(auto_error=False)
SESSION_HOURS = 8
LOGIN_LIMIT = 10
LOGIN_WINDOW = timedelta(minutes=15)


def _secret() -> str:
    secret = os.getenv("SECRET_KEY", "")
    if len(secret) < 32:
        raise RuntimeError("SECRET_KEY must contain at least 32 characters")
    return secret


def public_user(user: dict) -> dict:
    return {"id": str(user["_id"]), "name": user["name"], "email": user["email"]}


def session_for(user: dict) -> dict:
    signing_key = _secret()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=SESSION_HOURS)
    session_id = secrets.token_urlsafe(24)
    get_database().sessions.insert_one({
        "_id": session_id, "owner_id": user["_id"], "expires_at": expires_at,
    })
    token = jwt.encode(
        {"sub": str(user["_id"]), "jti": session_id, "iat": now, "exp": expires_at},
        signing_key, algorithm="HS256",
    )
    return {"access_token": token, "token_type": "bearer", "user": public_user(user)}


def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Sign in required")
    try:
        claims = jwt.decode(credentials.credentials, _secret(), algorithms=["HS256"])
        user_id = ObjectId(claims["sub"])
        active_session = get_database().sessions.find_one({
            "_id": claims["jti"], "owner_id": user_id,
        })
        user = users_collection().find_one({"_id": user_id}) if active_session else None
    except (jwt.PyJWTError, KeyError, ValueError, TypeError):
        user = None
    if not user:
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    return user


def revoke_token(token: str) -> None:
    try:
        claims = jwt.decode(token, _secret(), algorithms=["HS256"])
        get_database().sessions.delete_one({"_id": claims["jti"]})
    except (jwt.PyJWTError, KeyError):
        return


def register_user(name: str, email: str, password: str) -> dict:
    user = {
        "name": name.strip(), "email": email.strip().lower(),
        "password": password_context.hash(password),
        "created_at": datetime.now(timezone.utc),
    }
    try:
        user["_id"] = users_collection().insert_one(user).inserted_id
    except DuplicateKeyError as exc:
        raise HTTPException(status_code=409, detail="An account with this email already exists") from exc
    return user


def authenticate_password(email: str, password: str) -> dict:
    user = users_collection().find_one({"email": email.strip().lower()})
    if not user or not user.get("password") or not password_context.verify(password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return user


def check_login_limit(email: str, address: str) -> str:
    key = hashlib.sha256(f"{email.strip().lower()}:{address}".encode()).hexdigest()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    entry = get_database().login_attempts.find_one({"_id": key})
    if entry and entry["expires_at"] > now and entry["count"] >= LOGIN_LIMIT:
        raise HTTPException(status_code=429, detail="Too many sign in attempts. Try again in 15 minutes.")
    return key


def record_login_attempt(key: str, success: bool) -> None:
    attempts = get_database().login_attempts
    if success:
        attempts.delete_one({"_id": key})
        return
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    entry = attempts.find_one({"_id": key})
    if not entry or entry["expires_at"] <= now:
        attempts.replace_one({"_id": key}, {"_id": key, "count": 1,
                             "expires_at": now + LOGIN_WINDOW}, upsert=True)
    else:
        attempts.update_one({"_id": key}, {"$inc": {"count": 1}})


def verify_google_credential(credential: str) -> dict:
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    if not client_id:
        raise HTTPException(status_code=503, detail="Google sign in is not configured")
    try:
        info = id_token.verify_oauth2_token(credential, google_requests.Request(), client_id)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="Invalid Google credential") from exc
    email = info.get("email", "").strip().lower()
    if not info.get("sub") or not info.get("email_verified") or not email:
        raise HTTPException(status_code=401, detail="Google account email is not verified")
    return {"sub": info["sub"], "email": email, "name": info.get("name") or email.split("@")[0]}


def google_user(info: dict) -> dict:
    users = users_collection()
    user = users.find_one({"google_sub": info["sub"]})
    if user:
        return user
    if users.find_one({"email": info["email"]}):
        raise HTTPException(status_code=409, detail="This email has a password account. Sign in with your password and link Google in your profile.")
    user = {
        "name": info["name"], "email": info["email"], "google_sub": info["sub"],
        "created_at": datetime.now(timezone.utc),
    }
    try:
        user["_id"] = users.insert_one(user).inserted_id
    except DuplicateKeyError as exc:
        raise HTTPException(status_code=409, detail="Account already exists. Please sign in again.") from exc
    return user

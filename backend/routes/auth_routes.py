import os

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from pymongo.errors import DuplicateKeyError

from database.db import analyses_collection, get_database, users_collection
from services.auth_service import (
    authenticate_password, check_login_limit, current_user, google_user, public_user,
    record_login_attempt, revoke_token, bearer,
    register_user, session_for, verify_google_credential,
)
from services.rate_limit import enforce_rate_limit

router = APIRouter()


class SignupRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class GoogleRequest(BaseModel):
    credential: str = Field(min_length=50)


@router.post("/signup", status_code=201)
def signup(payload: SignupRequest, request: Request):
    if os.getenv("ALLOW_PASSWORD_SIGNUP", "false").lower() != "true":
        raise HTTPException(status_code=403, detail="New accounts must use Google sign in")
    enforce_rate_limit("signup", request.client.host if request.client else "unknown", 10, 60)
    if not payload.name.strip():
        raise HTTPException(status_code=422, detail="Name is required")
    return session_for(register_user(payload.name, payload.email, payload.password))


@router.post("/login")
def login(payload: LoginRequest, request: Request):
    key = check_login_limit(payload.email, request.client.host if request.client else "unknown")
    try:
        user = authenticate_password(payload.email, payload.password)
    except HTTPException:
        record_login_attempt(key, success=False)
        raise
    record_login_attempt(key, success=True)
    return session_for(user)


@router.post("/google")
def google_login(payload: GoogleRequest, request: Request):
    enforce_rate_limit("google", request.client.host if request.client else "unknown", 100, 15)
    return session_for(google_user(verify_google_credential(payload.credential)))


@router.post("/link-google")
def link_google(payload: GoogleRequest, user: dict = Depends(current_user)):
    info = verify_google_credential(payload.credential)
    if info["email"] != user["email"]:
        raise HTTPException(status_code=400, detail="Google email must match this account")
    if user.get("google_sub") and user["google_sub"] != info["sub"]:
        raise HTTPException(status_code=409, detail="Another Google account is already linked")
    try:
        users_collection().update_one({"_id": user["_id"]}, {"$set": {"google_sub": info["sub"]}})
    except DuplicateKeyError as exc:
        raise HTTPException(status_code=409, detail="Google account is linked elsewhere") from exc
    return {"message": "Google account linked"}


@router.get("/me")
def me(user: dict = Depends(current_user)):
    return {"user": public_user(user), "google_linked": bool(user.get("google_sub"))}


@router.post("/logout", status_code=204)
def logout(
    user: dict = Depends(current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
):
    revoke_token(credentials.credentials)


@router.delete("/me", status_code=204)
def delete_account(user: dict = Depends(current_user)):
    analyses_collection().delete_many({"owner_id": user["_id"]})
    get_database().sessions.delete_many({"owner_id": user["_id"]})
    users_collection().delete_one({"_id": user["_id"]})

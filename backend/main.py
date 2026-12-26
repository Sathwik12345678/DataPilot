"""DataPilot API entry point."""

import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware

load_dotenv()

from database.db import ensure_indexes, ping_database  # noqa: E402
from routes.auth_routes import router as auth_router  # noqa: E402
from routes.dataset_routes import router as dataset_router  # noqa: E402

@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_indexes()
    yield


app = FastAPI(title="DataPilot API", version="2.0.0", lifespan=lifespan)
app.add_middleware(GZipMiddleware, minimum_size=1000)
origins = [value.strip().rstrip("/") for value in os.getenv(
    "FRONTEND_ORIGINS", "http://localhost:5173"
).split(",") if value.strip()]
if "https://data-pilot-green.vercel.app" not in origins:
    origins.append("https://data-pilot-green.vercel.app")
app.add_middleware(
    CORSMiddleware, allow_origins=origins,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
app.include_router(dataset_router, tags=["Datasets"])


@app.get("/health")
def health() -> dict:
    ping_database()
    return {"status": "ok", "version": app.version}

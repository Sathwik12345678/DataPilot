"""Authenticated dataset analysis, history, and report endpoints."""

from datetime import datetime, timezone
from io import BytesIO

from bson import ObjectId
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse

from database.db import analyses_collection
from services.analysis_service import analyze_dataset, read_dataset
from services.auth_service import current_user
from services.rate_limit import enforce_rate_limit
from utils.pdf_generator import generate_pdf

router = APIRouter()


def _serialize(document: dict) -> dict:
    return {
        "id": str(document["_id"]),
        "filename": document["filename"],
        "created_at": document["created_at"].isoformat(),
        "result": document["result"],
    }


def _owned_analysis(analysis_id: str, user: dict) -> dict:
    if not ObjectId.is_valid(analysis_id):
        raise HTTPException(status_code=404, detail="Analysis not found")
    document = analyses_collection().find_one({
        "_id": ObjectId(analysis_id), "owner_id": user["_id"],
    })
    if not document:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return document


@router.post("/datasets/analyze", status_code=201)
def analyze_upload(file: UploadFile = File(...), user: dict = Depends(current_user)):
    enforce_rate_limit("upload", str(user["_id"]), 60, 60)
    frame, filename, file_hash = read_dataset(file)
    result = analyze_dataset(frame)
    document = {
        "owner_id": user["_id"], "filename": filename, "file_hash": file_hash,
        "created_at": datetime.now(timezone.utc), "result": result,
    }
    document["_id"] = analyses_collection().insert_one(document).inserted_id
    return _serialize(document)


@router.get("/analyses")
def list_analyses(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: dict = Depends(current_user),
):
    collection = analyses_collection()
    query = {"owner_id": user["_id"]}
    cursor = collection.find(query, {"filename": 1, "created_at": 1, "result.rows": 1,
                                     "result.columns": 1}).sort("created_at", -1).skip(offset).limit(limit)
    return {
        "items": [{
            "id": str(doc["_id"]), "filename": doc["filename"],
            "created_at": doc["created_at"].isoformat(),
            "rows": doc.get("result", {}).get("rows", 0),
            "columns": len(doc.get("result", {}).get("columns", [])),
        } for doc in cursor],
        "total": collection.count_documents(query),
        "limit": limit, "offset": offset,
    }


@router.get("/analyses/{analysis_id}")
def get_analysis(analysis_id: str, user: dict = Depends(current_user)):
    return _serialize(_owned_analysis(analysis_id, user))


@router.delete("/analyses/{analysis_id}", status_code=204)
def delete_analysis(analysis_id: str, user: dict = Depends(current_user)):
    document = _owned_analysis(analysis_id, user)
    analyses_collection().delete_one({"_id": document["_id"], "owner_id": user["_id"]})


@router.get("/analyses/{analysis_id}/report")
def download_report(analysis_id: str, user: dict = Depends(current_user)):
    document = _owned_analysis(analysis_id, user)
    pdf = generate_pdf(document)
    return StreamingResponse(
        BytesIO(pdf), media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="DataPilot_Report.pdf"'},
    )

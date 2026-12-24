"""Bounded, exact exploratory analysis for CSV and Excel uploads."""

import hashlib
import io
from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import HTTPException, UploadFile

MAX_FILE_BYTES = 20 * 1024 * 1024
MAX_ROWS = 100_000
MAX_COLUMNS = 100
ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}


def read_dataset(file: UploadFile) -> tuple[pd.DataFrame, str, str]:
    filename = Path(file.filename or "").name
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Upload a CSV, XLSX, or XLS file")
    chunks = []
    size = 0
    while chunk := file.file.read(1024 * 1024):
        size += len(chunk)
        if size > MAX_FILE_BYTES:
            raise HTTPException(status_code=413, detail="File exceeds the 20 MB limit")
        chunks.append(chunk)
    if not size:
        raise HTTPException(status_code=400, detail="The file is empty")
    content = b"".join(chunks)
    try:
        if extension == ".csv":
            frame = pd.read_csv(io.BytesIO(content), sep=None, engine="python",
                                on_bad_lines="error", encoding="utf-8-sig",
                                nrows=MAX_ROWS + 1)
        else:
            frame = pd.read_excel(io.BytesIO(content), nrows=MAX_ROWS + 1)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not read this dataset. Check its format and encoding.") from exc
    if frame.empty:
        raise HTTPException(status_code=400, detail="The dataset has no data rows")
    if len(frame) > MAX_ROWS or len(frame.columns) > MAX_COLUMNS:
        raise HTTPException(status_code=413, detail="Dataset exceeds the 100,000 row or 100 column limit")
    frame.columns = [str(name).strip() for name in frame.columns]
    if any(not name for name in frame.columns) or len(set(frame.columns)) != len(frame.columns):
        raise HTTPException(status_code=400, detail="Column names must be unique and nonempty")
    return frame, filename, hashlib.sha256(content).hexdigest()


def analyze_dataset(frame: pd.DataFrame) -> dict:
    numeric = frame.select_dtypes(include="number")
    statistics = {}
    histograms = {}
    for column in numeric.columns:
        values = pd.to_numeric(numeric[column], errors="coerce").replace(
            [np.inf, -np.inf], np.nan
        ).dropna()
        if values.empty:
            statistics[column] = {
                "count": 0, "mean": None, "median": None, "std": None,
                "min": None, "q1": None, "q3": None, "max": None,
            }
            histograms[column] = []
            continue
        statistics[column] = {
            "count": int(values.count()),
            "mean": round(float(values.mean()), 4),
            "median": round(float(values.median()), 4),
            "std": round(float(values.std(ddof=1)), 4) if len(values) > 1 else None,
            "min": round(float(values.min()), 4),
            "q1": round(float(values.quantile(0.25)), 4),
            "q3": round(float(values.quantile(0.75)), 4),
            "max": round(float(values.max()), 4),
        }
        if values.min() == values.max():
            histograms[column] = [{"range": str(round(float(values.iloc[0]), 4)), "count": len(values)}]
        else:
            counts, edges = np.histogram(values.to_numpy(dtype=float), bins=10)
            histograms[column] = [
                {"range": f"{edges[i]:.2f}–{edges[i + 1]:.2f}", "count": int(count)}
                for i, count in enumerate(counts)
            ]
    missing = {column: int(frame[column].isna().sum()) for column in frame.columns}
    return {
        "rows": len(frame), "columns": list(frame.columns),
        "column_types": {column: str(frame[column].dtype) for column in frame.columns},
        "missing_values": missing,
        "numeric_columns": list(numeric.columns),
        "statistics": statistics,
        "histograms": histograms,
        "quality": {
            "missing_cells": sum(missing.values()),
            "duplicate_rows": int(frame.duplicated().sum()),
        },
        "is_sampled": False,
    }

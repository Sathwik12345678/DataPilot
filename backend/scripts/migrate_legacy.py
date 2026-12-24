"""Import analyses embedded in legacy user documents. Safe to run repeatedly."""

import hashlib
from datetime import datetime, timezone

from database.db import ensure_indexes, get_database


def migrate() -> int:
    ensure_indexes()
    database = get_database()
    count = 0
    for user in database.users.find({"datasets_analyzed.0": {"$exists": True}}):
        for index, entry in enumerate(user.get("datasets_analyzed", [])):
            key = hashlib.sha256(f"{user['_id']}:{index}".encode()).hexdigest()
            raw_date = entry.get("analyzed_at")
            try:
                created_at = datetime.fromisoformat(raw_date)
                created_at = created_at.replace(tzinfo=timezone.utc) if created_at.tzinfo is None else created_at.astimezone(timezone.utc)
            except (TypeError, ValueError):
                created_at = datetime.now(timezone.utc)
            old_stats = entry.get("statistics") or {}
            statistics = {}
            for name, values in old_stats.items():
                statistics[name] = {
                    "count": None, "mean": values.get("mean"), "median": None,
                    "std": None, "min": values.get("min"), "q1": None,
                    "q3": None, "max": values.get("max"),
                }
            columns = list((entry.get("column_types") or {}).keys())
            missing = entry.get("missing_values") or {}
            result = {
                "rows": entry.get("rows", 0), "columns": columns,
                "column_types": entry.get("column_types") or {},
                "missing_values": missing, "numeric_columns": list(statistics),
                "statistics": statistics, "histograms": {},
                "quality": {"missing_cells": sum(missing.values()), "duplicate_rows": None},
                "is_sampled": None, "legacy": True,
            }
            outcome = database.analyses.update_one(
                {"legacy_key": key},
                {"$setOnInsert": {
                    "legacy_key": key, "owner_id": user["_id"],
                    "filename": entry.get("filename") or "Legacy dataset",
                    "created_at": created_at, "result": result,
                }},
                upsert=True,
            )
            count += bool(outcome.upserted_id)
    return count


if __name__ == "__main__":
    print(f"Imported {migrate()} legacy analyses")

"""Optional one-time import for accounts stored by the older local JSON fallback."""

import json
from pathlib import Path

from database.db import ensure_indexes, get_database
from scripts.migrate_legacy import migrate


def import_users() -> int:
    path = Path(__file__).resolve().parents[1] / "database" / "local_users.json"
    if not path.exists():
        return 0
    users = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(users, list):
        raise ValueError("local_users.json must contain a list")
    ensure_indexes()
    collection = get_database().users
    count = 0
    for user in users:
        if not isinstance(user, dict) or not user.get("email") or not user.get("password"):
            continue
        document = {key: value for key, value in user.items() if key != "_id"}
        document["email"] = document["email"].strip().lower()
        outcome = collection.update_one(
            {"email": document["email"]}, {"$setOnInsert": document}, upsert=True,
        )
        count += bool(outcome.upserted_id)
    migrate()
    return count


if __name__ == "__main__":
    print(f"Imported {import_users()} local accounts")

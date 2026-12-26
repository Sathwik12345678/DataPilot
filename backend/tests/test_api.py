from io import BytesIO

import mongomock
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from fastapi import HTTPException
from openpyxl import Workbook

import database.db as database
import routes.auth_routes as auth_routes
import services.auth_service as auth_service
import services.rate_limit as rate_limit
from main import app
from services.analysis_service import analyze_dataset


@pytest.fixture
def client(monkeypatch):
    mongo = mongomock.MongoClient()
    monkeypatch.setattr(database, "get_database", lambda: mongo.datapilot_test)
    monkeypatch.setattr(auth_service, "get_database", lambda: mongo.datapilot_test)
    monkeypatch.setattr(auth_routes, "get_database", lambda: mongo.datapilot_test)
    monkeypatch.setattr(rate_limit, "get_database", lambda: mongo.datapilot_test)
    monkeypatch.setenv("SECRET_KEY", "test-secret-key-with-more-than-32-characters")
    monkeypatch.setenv("ALLOW_PASSWORD_SIGNUP", "true")
    with TestClient(app) as test_client:
        yield test_client


def signup(client, email):
    response = client.post("/auth/signup", json={
        "name": "Test User", "email": email, "password": "strong-password-123",
    })
    assert response.status_code == 201
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_production_frontend_cors(client):
    response = client.options("/auth/login", headers={
        "Origin": "https://data-pilot-green.vercel.app",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
    })
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "https://data-pilot-green.vercel.app"


def test_authentication_and_owner_scoping(client):
    alice = signup(client, "alice@example.com")
    bob = signup(client, "bob@example.com")
    response = client.post("/datasets/analyze", headers=alice, files={
        "file": ("sample.csv", b"value,group\n2,A\n4,B\n", "text/csv"),
    })
    assert response.status_code == 201
    analysis_id = response.json()["id"]
    assert client.get(f"/analyses/{analysis_id}").status_code == 401
    assert client.get(f"/analyses/{analysis_id}", headers=bob).status_code == 404
    assert client.get(f"/analyses/{analysis_id}", headers=alice).status_code == 200
    assert client.get("/analyses", headers=bob).json()["total"] == 0
    assert client.get("/analyses", headers=alice).json()["total"] == 1
    assert client.get("/auth/me", headers=alice).status_code == 200
    assert client.post("/auth/logout", headers=alice).status_code == 204
    assert client.get("/auth/me", headers=alice).status_code == 401


def test_missing_values_and_pdf_export(client):
    headers = signup(client, "owner@example.com")
    response = client.post("/datasets/analyze", headers=headers, files={
        "file": ("missing.csv", b"empty,amount\n,2\n,4\n", "text/csv"),
    })
    assert response.status_code == 201
    result = response.json()["result"]
    assert result["rows"] == 2
    assert result["statistics"]["empty"]["mean"] is None
    assert result["statistics"]["amount"]["mean"] == 3
    report = client.get(f"/analyses/{response.json()['id']}/report", headers=headers)
    assert report.status_code == 200
    assert report.content.startswith(b"%PDF")
    assert len(report.content) > 1000


def test_bad_files_and_account_deletion(client):
    headers = signup(client, "delete@example.com")
    assert client.post("/datasets/analyze", headers=headers, files={
        "file": ("wrong.txt", b"x", "text/plain"),
    }).status_code == 400
    assert client.post("/datasets/analyze", headers=headers, files={
        "file": ("empty.csv", b"a,b\n", "text/csv"),
    }).status_code == 400
    assert client.delete("/auth/me", headers=headers).status_code == 204
    assert client.get("/auth/me", headers=headers).status_code == 401


def test_google_account_is_not_silently_linked(client, monkeypatch):
    headers = signup(client, "linked@example.com")
    monkeypatch.setattr(auth_routes, "verify_google_credential", lambda _: {
        "sub": "google-user-123", "email": "linked@example.com", "name": "Linked",
    })
    payload = {"credential": "x" * 50}
    assert client.post("/auth/google", json=payload).status_code == 409
    assert client.post("/auth/link-google", headers=headers, json=payload).status_code == 200
    assert client.post("/auth/google", json=payload).status_code == 200


def test_numeric_column_with_no_values():
    frame = pd.DataFrame({"empty": pd.Series([None, None], dtype="float64")})
    assert analyze_dataset(frame)["statistics"]["empty"]["count"] == 0
    assert analyze_dataset(frame)["histograms"]["empty"] == []


def test_login_rate_limit(client):
    signup(client, "limited@example.com")
    for _ in range(10):
        response = client.post("/auth/login", json={
            "email": "limited@example.com", "password": "wrong",
        })
        assert response.status_code == 401
    response = client.post("/auth/login", json={
        "email": "limited@example.com", "password": "wrong",
    })
    assert response.status_code == 429


def test_public_password_signup_is_disabled(client, monkeypatch):
    monkeypatch.setenv("ALLOW_PASSWORD_SIGNUP", "false")
    response = client.post("/auth/signup", json={
        "name": "New User", "email": "new@example.com", "password": "strong-password-123",
    })
    assert response.status_code == 403


def test_excel_upload(client):
    headers = signup(client, "excel@example.com")
    workbook = Workbook()
    sheet = workbook.active
    sheet.append(["revenue", "category"])
    sheet.append([12, "A"])
    sheet.append([18, "B"])
    stream = BytesIO()
    workbook.save(stream)
    response = client.post("/datasets/analyze", headers=headers, files={
        "file": ("example.xlsx", stream.getvalue(),
                 "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
    })
    assert response.status_code == 201
    assert response.json()["result"]["statistics"]["revenue"]["mean"] == 15


def test_row_limit(client):
    headers = signup(client, "limits@example.com")
    content = b"a,b\n" + b"1,2\n" * 100_001
    response = client.post("/datasets/analyze", headers=headers, files={
        "file": ("too-many.csv", content, "text/csv"),
    })
    assert response.status_code == 413


def test_shared_request_limit(client):
    rate_limit.enforce_rate_limit("example", "person", 2, 15)
    rate_limit.enforce_rate_limit("example", "person", 2, 15)
    with pytest.raises(HTTPException) as exc:
        rate_limit.enforce_rate_limit("example", "person", 2, 15)
    assert exc.value.status_code == 429

"""
Tests for TalentTrail Authentication & Security Endpoints
"""

import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_security_audit_endpoint():
    res = client.get("/api/auth/security-audit")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "secure"
    assert data["jwt_algorithm"] == "HS256"
    assert "password_policy" in data
    assert "rate_limiting" in data


def test_auth_me_guest_fallback():
    res = client.get("/api/auth/me")
    assert res.status_code == 200
    data = res.json()
    assert data["username"] == "guest_explorer"
    assert "Priya" in data["full_name"]


def test_register_login_flow():
    import uuid
    uniq = uuid.uuid4().hex[:6]
    username = f"user_{uniq}"
    email = f"{username}@test.com"
    pwd = "SecurePassword2026!"

    # 1. Register
    reg_payload = {
        "username": username,
        "email": email,
        "password": pwd,
        "full_name": f"Test User {uniq}",
        "target_role": "Machine Learning Engineer",
        "location": "Bengaluru, Karnataka",
        "role": "candidate"
    }
    reg_res = client.post("/api/auth/register", json=reg_payload)
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert "access_token" in reg_data
    assert reg_data["user"]["username"] == username

    # 2. Login
    login_res = client.post("/api/auth/login", json={"username": username, "password": pwd})
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    assert len(token) > 20

    # 3. Access Protected /me
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["username"] == username
    assert me_data["location"] == "Bengaluru, Karnataka"

    # 4. Weak Password Rejection
    weak_res = client.post("/api/auth/register", json={"username": f"weak_{uniq}", "password": "123"})
    assert weak_res.status_code == 400


def test_security_headers_present():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"

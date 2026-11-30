import os
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient
import httpx
import pytest

from app.main import app


@pytest.fixture()
def client(tmp_path: Path, monkeypatch):
    db_file = tmp_path / "test_pharmalead.db"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    monkeypatch.setenv("AI_PROVIDER", "offline")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("STALLED_DAYS_THRESHOLD", "7")

    with TestClient(app) as c:
        yield c


@pytest.fixture()
def auth_headers(client: TestClient) -> dict:
    res = client.post(
        "/api/auth/login",
        json={"email": "executive@aetherisbiopharma.com", "password": "Aetheris@2026"},
    )
    assert res.status_code == 200
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_executive_auth_and_authorization(client: TestClient, monkeypatch):
    # Protected CRM endpoints must reject unauthenticated requests
    assert client.get("/api/leads").status_code == 401
    assert client.get("/api/reps").status_code == 401
    assert client.get("/api/notifications").status_code == 401
    assert client.get("/api/analytics").status_code == 401
    assert client.post("/api/leads/l1/approve").status_code == 401
    assert client.post("/api/leads/l1/brief").status_code == 401

    # Invalid login must fail with 401
    bad = client.post(
        "/api/auth/login",
        json={"email": "executive@aetherisbiopharma.com", "password": "wrong-password"},
    )
    assert bad.status_code == 401

    # Valid login returns signed Bearer token
    good = client.post(
        "/api/auth/login",
        json={"email": "executive@aetherisbiopharma.com", "password": "Aetheris@2026"},
    )
    assert good.status_code == 200
    token = good.json()["token"]
    assert token

    # Demo login respects ENABLE_DEMO_LOGIN=false
    monkeypatch.setenv("ENABLE_DEMO_LOGIN", "false")
    assert client.post("/api/auth/demo-login").status_code == 403


def test_offline_startup_no_key_and_no_secret_leak(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["aiProvider"] == "offline"
    assert body["geminiConfigured"] is False
    assert "gemini_api_key" not in body
    assert "geminiApiKey" not in body


def test_offline_extraction_returns_null_for_missing_fields(client: TestClient):
    res = client.post(
        "/api/ai/extract",
        json={"text": "Kaveri Hospitals in Bengaluru requesting a bulk quotation for OncoPrime-X."},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["provider"] == "offline"
    assert data["orgName"] == "Kaveri Hospitals"
    assert data["orgType"] == "Hospital"
    assert data["territory"] == "Bengaluru"
    assert data["productInterest"] == "OncoPrime-X"
    assert data["intent"] == "Bulk Quotation"
    assert isinstance(data["supportingText"], dict)

    # Missing fields return null
    res2 = client.post(
        "/api/ai/extract",
        json={"text": "Please send general brochure details."},
    )
    assert res2.status_code == 200
    d2 = res2.json()
    assert d2["orgName"] is None
    assert d2["territory"] is None


def test_gemini_extraction_success_and_fallbacks(client: TestClient, monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "test-dummy-not-real")

    # 1. Valid structured output from Gemini
    valid_json = (
        '{"orgName":"Manipal Hospitals","orgType":"Hospital","territory":"Bengaluru",'
        '"therapeuticArea":"Cardiology","productInterest":"CardioShield-AF",'
        '"intent":"Demo Request","supportingEvidence":[{"field":"orgName","quote":"Manipal Hospitals"}]}'
    )
    with patch("app.ai_service._call_gemini_structured", return_value=valid_json):
        res = client.post("/api/ai/extract", json={"text": "Manipal Hospitals Bengaluru demo CardioShield-AF"})
        assert res.status_code == 200
        assert res.json()["provider"] == "gemini"
        assert res.json()["orgName"] == "Manipal Hospitals"

    # 2. Malformed output falls back cleanly to offline
    with patch("app.ai_service._call_gemini_structured", return_value="{bad json"):
        res = client.post("/api/ai/extract", json={"text": "Manipal Hospitals Bengaluru demo"})
        assert res.status_code == 200
        body = res.json()
        assert body["provider"] == "offline"
        assert "malformed" in (body["fallbackReason"] or "").lower()

    # 3. Timeout falls back cleanly to offline
    with patch("app.ai_service._call_gemini_structured", side_effect=TimeoutError("timed out")):
        res = client.post("/api/ai/extract", json={"text": "Manipal Hospitals Bengaluru demo"})
        assert res.status_code == 200
        body = res.json()
        assert body["provider"] == "offline"
        assert "timed out" in (body["fallbackReason"] or "").lower()


def test_duplicate_detection_and_creation(client: TestClient):
    payload = {
        "orgName": "Apollo Hospitals Bengaluru",
        "orgType": "Hospital",
        "therapeuticArea": "Oncology",
        "productInterest": "OncoPrime-X",
        "orderPotential": "₹25L+/month",
        "intent": "Bulk Quotation",
        "territory": "Bengaluru",
        "email": "test@apolloblr.example.in",
        "phone": "9900112233",
        "consent": True,
        "allowDuplicate": False,
    }
    res = client.post("/api/leads", json=payload)
    assert res.status_code == 409

    payload["allowDuplicate"] = True
    res2 = client.post("/api/leads", json=payload)
    assert res2.status_code == 201
    created = res2.json()
    assert created["aiScore"] >= 80
    assert created["approvalStatus"] == "Pending Approval"


def test_idempotent_notification_on_approval(client: TestClient, auth_headers: dict):
    # l1 starts as Pending Approval assigned to r1
    res1 = client.post("/api/leads/l1/approve", headers=auth_headers)
    assert res1.status_code == 200
    assert res1.json()["notificationCreated"] is True
    assert res1.json()["lead"]["approvalStatus"] == "Approved"

    # Retry approval -> idempotent, no duplicate notification
    res2 = client.post("/api/leads/l1/approve", headers=auth_headers)
    assert res2.status_code == 200
    assert res2.json()["notificationCreated"] is False

    notifs = client.get("/api/notifications", headers=auth_headers).json()
    l1_notifs = [n for n in notifs if n["leadId"] == "l1" and n["eventType"] == "ASSIGNMENT_APPROVED"]
    assert len(l1_notifs) == 1


def test_blocked_outreach_when_consent_missing(client: TestClient, auth_headers: dict):
    # l5 has consent=False
    brief_res = client.post("/api/leads/l5/brief", headers=auth_headers)
    assert brief_res.status_code == 200
    brief = brief_res.json()
    assert brief["contactAllowed"] is False
    assert brief["allowedChannels"] == []
    assert brief["emailDraft"] is None
    assert "consent" in brief["policyReason"].lower()
    assert len(brief["allowedInternalActions"]) >= 1

    # Attempt to record interaction must be blocked (403)
    int_res = client.post(
        "/api/leads/l5/interactions",
        json={"channel": "Email", "notes": "Attempted outreach", "approved": True},
        headers=auth_headers,
    )
    assert int_res.status_code == 403


def test_overdue_followup_and_stalled_detection(client: TestClient, auth_headers: dict):
    leads = client.get("/api/leads", headers=auth_headers).json()
    l3 = next(l for l in leads if l["id"] == "l3")
    assert l3["isOverdue"] is True
    assert l3["stalledReason"] is not None
    assert "overdue" in l3["stalledReason"].lower()


def test_ollama_lead_brief_success_and_policy_preserved(client: TestClient, auth_headers: dict, monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "ollama")
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    monkeypatch.setenv("OLLAMA_MODEL", "qwen2.5:1.5b")

    mock_resp = MagicMock()
    mock_resp.raise_for_status.return_value = None
    mock_resp.json.return_value = {
        "message": {
            "role": "assistant",
            "content": "Medanta Heart Institute Mumbai is a high-priority cardiology hospital requesting a CardioShield-AF demo.",
        }
    }
    mock_post = AsyncMock(return_value=mock_resp)

    with patch("app.ai_service.httpx.AsyncClient.post", mock_post):
        # l2 is approved with consent -> Local AI summary + permitted outreach
        res = client.post("/api/leads/l2/brief", headers=auth_headers)
        assert res.status_code == 200
        body = res.json()
        assert body["provider"] == "ollama"
        assert "Medanta Heart Institute" in body["summary"]
        assert body["contactAllowed"] is True
        assert body["emailDraft"] is not None

        # l5 is missing consent -> Local AI summary, but policy MUST still block outreach
        res_blocked = client.post("/api/leads/l5/brief", headers=auth_headers)
        assert res_blocked.status_code == 200
        blocked_body = res_blocked.json()
        assert blocked_body["provider"] == "ollama"
        assert blocked_body["contactAllowed"] is False
        assert blocked_body["emailDraft"] is None
        assert "consent" in blocked_body["policyReason"].lower()


def test_ollama_unavailable_and_invalid_output_fallbacks(client: TestClient, auth_headers: dict, monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "ollama")

    # 1. Unavailable Ollama (ConnectError) -> falls back cleanly to offline
    with patch(
        "app.ai_service.httpx.AsyncClient.post",
        AsyncMock(side_effect=httpx.ConnectError("Connection refused")),
    ):
        res = client.post("/api/leads/l2/brief", headers=auth_headers)
        assert res.status_code == 200
        body = res.json()
        assert body["provider"] == "offline"
        assert "unavailable" in (body["fallbackReason"] or "").lower()

    # 2. Invalid/empty Ollama output -> falls back cleanly to offline
    bad_resp = MagicMock()
    bad_resp.raise_for_status.return_value = None
    bad_resp.json.return_value = {"message": {"content": ""}}
    with patch("app.ai_service.httpx.AsyncClient.post", AsyncMock(return_value=bad_resp)):
        res2 = client.post("/api/leads/l2/brief", headers=auth_headers)
        assert res2.status_code == 200
        body2 = res2.json()
        assert body2["provider"] == "offline"
        assert "empty or invalid" in (body2["fallbackReason"] or "").lower()


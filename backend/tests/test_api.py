import os
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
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
        '"intent":"Demo Request","supportingText":{"orgName":"Manipal Hospitals"}}'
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


def test_idempotent_notification_on_approval(client: TestClient):
    # l1 starts as Pending Approval assigned to r1
    res1 = client.post("/api/leads/l1/approve")
    assert res1.status_code == 200
    assert res1.json()["notificationCreated"] is True
    assert res1.json()["lead"]["approvalStatus"] == "Approved"

    # Retry approval -> idempotent, no duplicate notification
    res2 = client.post("/api/leads/l1/approve")
    assert res2.status_code == 200
    assert res2.json()["notificationCreated"] is False

    notifs = client.get("/api/notifications").json()
    l1_notifs = [n for n in notifs if n["leadId"] == "l1" and n["eventType"] == "ASSIGNMENT_APPROVED"]
    assert len(l1_notifs) == 1


def test_blocked_outreach_when_consent_missing(client: TestClient):
    # l5 has consent=False
    brief_res = client.post("/api/leads/l5/brief")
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
    )
    assert int_res.status_code == 403


def test_overdue_followup_and_stalled_detection(client: TestClient):
    leads = client.get("/api/leads").json()
    l3 = next(l for l in leads if l["id"] == "l3")
    assert l3["isOverdue"] is True
    assert l3["stalledReason"] is not None
    assert "overdue" in l3["stalledReason"].lower()

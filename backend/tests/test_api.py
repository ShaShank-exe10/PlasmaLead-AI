import os
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient
import httpx
import pytest

from app.ai_service import reset_ai_caches
from app.main import app


@pytest.fixture()
def client(tmp_path: Path, monkeypatch):
    reset_ai_caches()
    db_file = tmp_path / "test_pharmalead.db"
    monkeypatch.setenv("DATABASE_URL", "")
    monkeypatch.setenv("DATABASE_URL_UNPOOLED", "")
    monkeypatch.setenv("DB_PROVIDER", "sqlite")
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    monkeypatch.setenv("AI_PROVIDER", "offline")
    monkeypatch.setenv("OPENROUTER_API_KEY", "")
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

    # Demo login is disabled by default (403) and enabled only when ENABLE_DEMO_LOGIN=true
    monkeypatch.delenv("ENABLE_DEMO_LOGIN", raising=False)
    assert client.post("/api/auth/demo-login").status_code == 403
    monkeypatch.setenv("ENABLE_DEMO_LOGIN", "true")
    assert client.post("/api/auth/demo-login").status_code == 200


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


def test_openrouter_extraction_cache_and_3tier_fallback(client: TestClient, monkeypatch):
    reset_ai_caches()
    monkeypatch.setenv("AI_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-v1-test-dummy-not-real")
    monkeypatch.setenv("OPENROUTER_MODEL", "openrouter/free")

    sample_json = (
        '{"orgName":"Sahyadri Hospitals","orgType":"Hospital","territory":"Mumbai",'
        '"therapeuticArea":"Oncology","productInterest":"OncoPrime-X",'
        '"intent":"Bulk Quotation","supportingEvidence":[{"field":"orgName","quote":"Sahyadri Hospitals"}]}'
    )
    with patch("app.ai_service._call_openrouter_json", return_value=(sample_json, "nvidia/nemotron-3.5-lightning:free")) as mock_or:
        res1 = client.post("/api/ai/extract", json={"text": "Sahyadri Hospitals Mumbai bulk quotation OncoPrime-X"})
        assert res1.status_code == 200
        d1 = res1.json()
        assert d1["provider"] == "openrouter"
        assert d1["modelUsed"] == "nvidia/nemotron-3.5-lightning:free"
        assert d1["orgName"] == "Sahyadri Hospitals"

        # Second identical call must hit cache (mock_or called only once)
        res2 = client.post("/api/ai/extract", json={"text": "Sahyadri Hospitals Mumbai bulk quotation OncoPrime-X"})
        assert res2.status_code == 200
        assert mock_or.call_count == 1

    # 3-tier fallback on HTTP 429 when Ollama is also unavailable -> offline
    req = httpx.Request("POST", "https://openrouter.ai/api/v1/chat/completions")
    resp_429 = httpx.Response(429, request=req)
    with patch("app.ai_service._call_openrouter_json", side_effect=httpx.HTTPStatusError("429", request=req, response=resp_429)), \
         patch("app.ai_service._try_ollama_extract", return_value=None):
        res3 = client.post("/api/ai/extract", json={"text": "Kaveri Hospitals in Bengaluru requesting bulk quotation for OncoPrime-X."})
        assert res3.status_code == 200
        d3 = res3.json()
        assert d3["provider"] == "offline"
        assert "429" in (d3["fallbackReason"] or "")


def test_openrouter_lead_brief_policy_and_fallback(client: TestClient, auth_headers: dict, monkeypatch):
    reset_ai_caches()
    monkeypatch.setenv("AI_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-v1-test-dummy-not-real")
    monkeypatch.setenv("OPENROUTER_MODEL", "openrouter/free")

    brief_json = (
        '{"summary":"Medanta Heart Institute Mumbai is a high-priority cardiology hospital requesting CardioShield-AF.",'
        '"supportingFacts":["Hospital in Mumbai","Cardiology interest","Score 88/100"],'
        '"nextBestAction":"Schedule executive discovery call within 48 hours.",'
        '"emailDraft":"Subject: CardioShield-AF Demo\\n\\nDear Team, let us schedule a call."}'
    )
    with patch("app.ai_service._call_openrouter_json_async", AsyncMock(return_value=(brief_json, "nvidia/nemotron-3-ultra-550b-a55b:free"))):
        # Approved lead with consent -> openrouter brief + emailDraft permitted
        res = client.post("/api/leads/l2/brief", headers=auth_headers)
        assert res.status_code == 200
        b = res.json()
        assert b["provider"] == "openrouter"
        assert b["contactAllowed"] is True
        assert b["emailDraft"] is not None

        # Consent missing (l5) -> compliance gate MUST still strip emailDraft
        res_blocked = client.post("/api/leads/l5/brief", headers=auth_headers)
        assert res_blocked.status_code == 200
        b_blocked = res_blocked.json()
        assert b_blocked["provider"] == "openrouter"
        assert b_blocked["contactAllowed"] is False
        assert b_blocked["emailDraft"] is None

    # Fallback: OpenRouter fails + Ollama unavailable -> offline brief
    with patch("app.ai_service._call_openrouter_json_async", AsyncMock(side_effect=TimeoutError("timeout"))), \
         patch("app.ai_service._call_ollama_summary", AsyncMock(side_effect=httpx.ConnectError("refused"))):
        reset_ai_caches()
        res_fb = client.post("/api/leads/l2/brief", headers=auth_headers)
        assert res_fb.status_code == 200
        assert res_fb.json()["provider"] == "offline"
        assert "timed out" in (res_fb.json()["fallbackReason"] or "").lower()


def test_conversion_likelihood_boundaries_and_missing_history(client: TestClient, auth_headers: dict):
    from app.domain import estimate_conversion_likelihood

    # Low boundary with missing consent, overdue, no interactions
    low_est = estimate_conversion_likelihood(
        {
            "aiScore": 20,
            "intent": "Product Inquiry",
            "orderPotential": "< ₹5L/month",
            "status": "Pending",
            "approvalStatus": "Pending Approval",
            "consent": False,
            "daysSinceLastActivity": 12,
            "isOverdue": True,
            "stalledReason": "Overdue follow-up",
        },
        interaction_count=0,
    )
    assert low_est["isHeuristicEstimate"] is True
    assert 5 <= low_est["conversionLikelihood"] <= 95
    assert low_est["opportunityRiskLevel"] in ("High", "Critical")
    assert len(low_est["negativeFactors"]) >= 2

    # High boundary with accepted stage, bulk quotation, interactions, consent, approval
    high_est = estimate_conversion_likelihood(
        {
            "aiScore": 98,
            "intent": "Bulk Quotation",
            "orderPotential": "₹25L+/month",
            "status": "Accepted",
            "approvalStatus": "Approved",
            "consent": True,
            "daysSinceLastActivity": 0,
            "isOverdue": False,
            "stalledReason": None,
        },
        interaction_count=4,
    )
    assert high_est["conversionLikelihood"] <= 95
    assert high_est["opportunityRiskLevel"] == "Low"
    assert len(high_est["positiveFactors"]) >= 3

    # Verify serialized lead exposes conversion fields & score explanations
    leads = client.get("/api/leads", headers=auth_headers).json()
    assert all("conversionLikelihood" in l and "scoreExplanations" in l for l in leads)


def test_rep_recommendation_and_executive_reassignment(client: TestClient, auth_headers: dict):
    rec_res = client.get("/api/leads/l1/recommendation", headers=auth_headers)
    assert rec_res.status_code == 200
    rec = rec_res.json()
    assert rec["recommendedRep"]["id"] == "r1"
    assert rec["matchScore"] >= 70
    assert len(rec["matchingFactors"]) >= 1
    assert len(rec["alternativeReps"]) >= 1

    # Reassign l1 to r3 and verify persistence + audit log
    reas_res = client.post(
        "/api/leads/l1/reassign",
        json={"repId": "r3", "reason": "Balancing Bengaluru oncology load"},
        headers=auth_headers,
    )
    assert reas_res.status_code == 200
    assert reas_res.json()["assignedRepId"] == "r3"
    assert "Balancing Bengaluru" in reas_res.json()["assignmentReasoning"]


def test_csv_validation_preview_import_and_lead_source(client: TestClient, auth_headers: dict):
    # Unauthorized import blocked
    assert client.post("/api/leads/import-csv", json={"filename": "a.csv", "csvContent": "a,b\n1,2"}).status_code == 401

    # Missing required columns -> 400
    bad_cols = client.post(
        "/api/leads/import-csv",
        json={"filename": "bad.csv", "csvContent": "orgName,email\nTest,a@b.com"},
        headers=auth_headers,
    )
    assert bad_cols.status_code == 400

    # Valid + duplicate + row-level error in one CSV
    csv_text = (
        "orgName,orgType,therapeuticArea,productInterest,orderPotential,intent,territory,email,phone,consent,leadSource\n"
        "\"[SYNTHETIC] New Horizon Hospital\",Hospital,Oncology,OncoPrime-X,₹25L+/month,Bulk Quotation,Bengaluru,newhorizon@example.in,9800112233,true,Conference & Exhibition\n"
        "\"Apollo Hospitals Bengaluru\",Hospital,Oncology,OncoPrime-X,₹25L+/month,Bulk Quotation,Bengaluru,dup@example.in,9800112233,true,CSV Import\n"
        "\"Broken Email Clinic\",Clinic,Vaccines,RotaGuard-V,< ₹5L/month,Product Inquiry,Chennai,not-an-email,9800112233,true,CSV Import\n"
    )
    with patch("app.ai_service._call_openrouter_json") as mock_or:
        prev = client.post(
            "/api/leads/import-csv",
            json={"filename": "batch.csv", "csvContent": csv_text, "previewOnly": True},
            headers=auth_headers,
        )
        assert prev.status_code == 200
        pdata = prev.json()
        assert pdata["validCount"] == 1
        assert pdata["skippedDuplicates"] == 1
        assert pdata["errorCount"] == 1
        assert mock_or.call_count == 0  # Bulk import MUST NOT call OpenRouter

        committed = client.post(
            "/api/leads/import-csv",
            json={"filename": "batch.csv", "csvContent": csv_text, "previewOnly": False},
            headers=auth_headers,
        )
        assert committed.status_code == 200
        cdata = committed.json()
        assert cdata["importedCount"] == 1
        assert cdata["importedLeads"][0]["leadSource"] == "Conference & Exhibition"


def test_stalled_notification_idempotency_and_structured_nba(client: TestClient, auth_headers: dict):
    # First analytics call syncs stalled notification for l3 (overdue)
    a1 = client.get("/api/analytics", headers=auth_headers)
    assert a1.status_code == 200
    assert a1.json()["kpis"]["stalledOpportunities"] >= 1
    assert "sourceDistribution" in a1.json()
    assert "riskDistribution" in a1.json()

    # Second analytics call must not create duplicate STALLED_OPPORTUNITY notifications
    client.get("/api/analytics", headers=auth_headers)
    notifs = client.get("/api/notifications", headers=auth_headers).json()
    l3_stalled = [n for n in notifs if n["leadId"] == "l3" and n["eventType"] == "STALLED_OPPORTUNITY"]
    assert len(l3_stalled) == 1

    # Structured NBA respects consent block on l5
    brief_l5 = client.post("/api/leads/l5/brief", headers=auth_headers).json()
    assert brief_l5["recommendedAction"] == "Obtain customer consent"
    assert brief_l5["recommendedChannel"] == "Internal Review Only"
    assert brief_l5["contactAllowed"] is False
    assert len(brief_l5["complianceRestrictions"]) >= 1


def test_cors_origins_normalized_and_vercel_allowed(monkeypatch):
    from app.config import get_settings

    # Trailing slashes in CORS_ORIGINS must be stripped so Starlette CORSMiddleware matches browser Origin
    monkeypatch.setenv(
        "CORS_ORIGINS",
        "https://plasma-lead-ai-eajs.vercel.app/, http://localhost:5173/",
    )
    settings = get_settings()
    assert "https://plasma-lead-ai-eajs.vercel.app" in settings.cors_origins
    assert "http://localhost:5173" in settings.cors_origins

    # Empty CORS_ORIGINS falls back to safe explicit origins including production Vercel
    monkeypatch.setenv("CORS_ORIGINS", "")
    fallback_settings = get_settings()
    assert "https://plasma-lead-ai-eajs.vercel.app" in fallback_settings.cors_origins
    assert "*" not in fallback_settings.cors_origins



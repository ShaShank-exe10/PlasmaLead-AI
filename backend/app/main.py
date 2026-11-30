import base64
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import hashlib
import hmac
import json
import time
from typing import Optional
import uuid

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .ai_service import extract_lead_from_text, generate_lead_brief, get_ai_usage_stats
from .config import Settings, get_settings
from .db import get_connection, init_db
from .domain import (
    assign_rep,
    compute_ai_score,
    evaluate_outreach_policy,
    generate_ai_reason,
    serialize_lead,
)
from .schemas import (
    ExecutiveLoginRequest,
    ExtractRequest,
    ExtractionDraft,
    InteractionCreate,
    LeadBriefResponse,
    LeadCreate,
    LeadUpdate,
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    init_db(settings.database_path)
    yield


app = FastAPI(title="PharmaLead AI API", version="1.3.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(get_settings().cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _create_executive_token(email: str, settings: Settings, ttl_seconds: int = 43200) -> str:
    payload = {
        "sub": email,
        "role": "Executive",
        "exp": int(time.time()) + ttl_seconds,
    }
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(settings.auth_secret.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def require_executive(
    authorization: Optional[str] = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Executive authentication required.")
    token = authorization[7:].strip()
    parts = token.split(".", 1)
    if len(parts) != 2:
        raise HTTPException(status_code=401, detail="Invalid authentication token.")
    b64, sig = parts
    expected_sig = hmac.new(
        settings.auth_secret.encode("utf-8"), b64.encode("ascii"), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        raise HTTPException(status_code=401, detail="Invalid authentication token.")
    try:
        padded = b64 + "=" * (-len(b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=401, detail="Malformed authentication token.")
    if payload.get("exp", 0) < int(time.time()):
        raise HTTPException(status_code=401, detail="Executive session expired. Please sign in again.")
    if payload.get("role") != "Executive":
        raise HTTPException(status_code=403, detail="Executive role required.")
    return payload


def get_db(settings: Settings = Depends(get_settings)):
    conn = get_connection(settings.database_path)
    try:
        yield conn
    finally:
        conn.close()


@app.get("/api/health")
def health(settings: Settings = Depends(get_settings)):
    return {"status": "ok", **settings.to_public_dict(), "aiUsage": get_ai_usage_stats()}


@app.get("/api/reps")
def list_reps(conn=Depends(get_db), _exec=Depends(require_executive)):
    rows = conn.execute("SELECT * FROM sales_reps ORDER BY name ASC").fetchall()
    return [
        {
            "id": r["id"],
            "name": r["name"],
            "territory": r["territory"],
            "specialty": json.loads(r["specialty_json"]),
            "activeLeads": r["active_leads"],
            "avatar": r["avatar"],
        }
        for r in rows
    ]


@app.get("/api/leads")
def list_leads(
    search: Optional[str] = Query(default=None),
    territory: Optional[str] = Query(default=None),
    stalled_only: bool = Query(default=False),
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    rows = conn.execute("SELECT * FROM leads ORDER BY ai_score DESC, submitted_at DESC").fetchall()
    leads = [serialize_lead(r, settings.stalled_days_threshold) for r in rows]

    if search:
        q = search.lower().strip()
        leads = [
            l
            for l in leads
            if q in l["orgName"].lower()
            or q in l["territory"].lower()
            or q in l["therapeuticArea"].lower()
        ]
    if territory:
        leads = [l for l in leads if l["territory"] == territory]
    if stalled_only:
        leads = [l for l in leads if l["stalledReason"] is not None]

    return leads


@app.post("/api/leads", status_code=201)
def create_lead(
    payload: LeadCreate,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    if not payload.consent:
        raise HTTPException(
            status_code=400,
            detail="Mandatory B2B data privacy & compliance consent is required.",
        )

    if not payload.allowDuplicate:
        dup = conn.execute(
            "SELECT * FROM leads WHERE LOWER(TRIM(org_name)) = LOWER(TRIM(?)) LIMIT 1",
            (payload.orgName,),
        ).fetchone()
        if dup:
            raise HTTPException(
                status_code=409,
                detail={
                    "message": f"Possible duplicate organization '{dup['org_name']}' already exists.",
                    "existingLead": serialize_lead(dup, settings.stalled_days_threshold),
                },
            )

    data = payload.model_dump()
    score, breakdown = compute_ai_score(data)
    ai_reason = generate_ai_reason(data, score)
    rep = assign_rep(conn, payload.territory, payload.therapeuticArea)
    rep_id = rep["id"] if rep else None

    status = (
        "Hot Lead"
        if score >= 80
        else "Qualified"
        if score >= 65
        else "In Review"
        if score >= 50
        else "Pending"
    )
    now_iso = _utc_now()
    lead_id = f"l-{uuid.uuid4().hex[:8]}"

    with conn:
        conn.execute(
            """
            INSERT INTO leads (
                id, org_name, org_type, therapeutic_area, product_interest,
                order_potential, intent, territory, email, phone, ai_score,
                assigned_rep_id, status, approval_status, ai_reason,
                submitted_at, follow_up_date, last_activity_at, consent,
                score_breakdown_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                lead_id,
                payload.orgName.strip(),
                payload.orgType,
                payload.therapeuticArea,
                payload.productInterest or "",
                payload.orderPotential,
                payload.intent,
                payload.territory,
                payload.email.strip(),
                payload.phone or "",
                score,
                rep_id,
                status,
                "Pending Approval",
                ai_reason,
                now_iso,
                payload.followUpDate,
                now_iso,
                1 if payload.consent else 0,
                json.dumps(breakdown),
            ),
        )
        conn.execute(
            "INSERT INTO audit_logs (id, entity_type, entity_id, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (
                f"aud-{uuid.uuid4().hex[:8]}",
                "lead",
                lead_id,
                "CREATED",
                f"Score={score}; AssignedRep={rep_id}",
                now_iso,
            ),
        )

    created = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    return serialize_lead(created, settings.stalled_days_threshold)


@app.post("/api/leads/{lead_id}/approve")
def approve_lead_assignment(
    lead_id: str,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    lead = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    rep_id = lead["assigned_rep_id"]
    if not rep_id:
        rep = assign_rep(conn, lead["territory"], lead["therapeutic_area"])
        rep_id = rep["id"] if rep else None

    if not rep_id:
        raise HTTPException(status_code=400, detail="No sales representative available to assign")

    now_iso = _utc_now()
    notif_id = f"notif-{uuid.uuid4().hex[:8]}"
    message = (
        f"Approved assignment: {lead['org_name']} ({lead['therapeutic_area']}, "
        f"Score {lead['ai_score']}/100) is ready for follow-up."
    )

    with conn:
        conn.execute(
            """
            UPDATE leads
            SET approval_status = 'Approved',
                status = CASE WHEN status = 'Pending' THEN 'Qualified' ELSE status END,
                assigned_rep_id = ?,
                last_activity_at = ?
            WHERE id = ?
            """,
            (rep_id, now_iso, lead_id),
        )
        # Idempotent notification creation inside the SAME transaction
        cursor = conn.execute(
            """
            INSERT OR IGNORE INTO notifications (
                id, rep_id, lead_id, event_type, message, is_read, created_at
            ) VALUES (?, ?, ?, 'ASSIGNMENT_APPROVED', ?, 0, ?)
            """,
            (notif_id, rep_id, lead_id, message, now_iso),
        )
        notif_created = cursor.rowcount > 0
        if notif_created:
            conn.execute(
                "UPDATE sales_reps SET active_leads = active_leads + 1 WHERE id = ?",
                (rep_id,),
            )
        conn.execute(
            "INSERT INTO audit_logs (id, entity_type, entity_id, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (
                f"aud-{uuid.uuid4().hex[:8]}",
                "lead",
                lead_id,
                "ASSIGNMENT_APPROVED",
                f"Rep={rep_id}; NotificationCreated={notif_created}",
                now_iso,
            ),
        )

    updated = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    return {
        "lead": serialize_lead(updated, settings.stalled_days_threshold),
        "notificationCreated": notif_created,
    }


@app.patch("/api/leads/{lead_id}")
def update_lead(
    lead_id: str,
    payload: LeadUpdate,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    lead = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    updates = []
    params = []
    if payload.status is not None:
        updates.append("status = ?")
        params.append(payload.status)
    if payload.consent is not None:
        updates.append("consent = ?")
        params.append(1 if payload.consent else 0)
    if payload.followUpDate is not None:
        updates.append("follow_up_date = ?")
        params.append(payload.followUpDate)
    if payload.productInterest is not None:
        updates.append("product_interest = ?")
        params.append(payload.productInterest)

    if updates:
        updates.append("last_activity_at = ?")
        params.append(_utc_now())
        params.append(lead_id)
        with conn:
            conn.execute(f"UPDATE leads SET {', '.join(updates)} WHERE id = ?", params)

    updated = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    return serialize_lead(updated, settings.stalled_days_threshold)


@app.get("/api/notifications")
def list_notifications(
    repId: Optional[str] = Query(default=None),
    unreadOnly: bool = Query(default=False),
    conn=Depends(get_db),
    _exec=Depends(require_executive),
):
    sql = """
        SELECT n.*, r.name AS rep_name, l.org_name AS org_name
        FROM notifications n
        LEFT JOIN sales_reps r ON r.id = n.rep_id
        LEFT JOIN leads l ON l.id = n.lead_id
        WHERE 1=1
    """
    params = []
    if repId:
        sql += " AND n.rep_id = ?"
        params.append(repId)
    if unreadOnly:
        sql += " AND n.is_read = 0"
    sql += " ORDER BY n.created_at DESC"

    rows = conn.execute(sql, params).fetchall()
    return [
        {
            "id": r["id"],
            "repId": r["rep_id"],
            "repName": r["rep_name"],
            "leadId": r["lead_id"],
            "orgName": r["org_name"],
            "eventType": r["event_type"],
            "message": r["message"],
            "isRead": bool(r["is_read"]),
            "createdAt": r["created_at"],
        }
        for r in rows
    ]


@app.post("/api/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: str,
    conn=Depends(get_db),
    _exec=Depends(require_executive),
):
    with conn:
        cur = conn.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", (notif_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Notification not found")
    return {"id": notif_id, "isRead": True}


@app.post("/api/ai/extract", response_model=ExtractionDraft)
def ai_extract_lead(
    payload: ExtractRequest,
    settings: Settings = Depends(get_settings),
):
    return extract_lead_from_text(payload.text, settings)


@app.post("/api/leads/{lead_id}/brief", response_model=LeadBriefResponse)
async def ai_lead_brief(
    lead_id: str,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    row = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Lead not found")

    lead = serialize_lead(row, settings.stalled_days_threshold)
    rep = None
    if lead["assignedRepId"]:
        rep = conn.execute(
            "SELECT name FROM sales_reps WHERE id = ?", (lead["assignedRepId"],)
        ).fetchone()
    policy = evaluate_outreach_policy(lead)
    return await generate_lead_brief(lead, rep["name"] if rep else None, policy, settings)


@app.post("/api/leads/{lead_id}/interactions", status_code=201)
def record_interaction(
    lead_id: str,
    payload: InteractionCreate,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    if not payload.approved:
        raise HTTPException(
            status_code=400,
            detail="Human approval confirmation is required before recording an interaction.",
        )

    # Revalidate current lead state from SQLite before recording any outreach
    row = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Lead not found")

    lead = serialize_lead(row, settings.stalled_days_threshold)
    policy = evaluate_outreach_policy(lead)
    if not policy["contactAllowed"]:
        raise HTTPException(status_code=403, detail=policy["policyReason"])
    if payload.channel not in policy["allowedChannels"]:
        raise HTTPException(
            status_code=403,
            detail=f"Channel '{payload.channel}' is not permitted by current policy.",
        )

    now_iso = _utc_now()
    interaction_id = f"int-{uuid.uuid4().hex[:8]}"
    with conn:
        conn.execute(
            "INSERT INTO interactions (id, lead_id, rep_id, channel, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (interaction_id, lead_id, lead["assignedRepId"], payload.channel, payload.notes, now_iso),
        )
        conn.execute(
            "UPDATE leads SET last_activity_at = ?, status = 'Accepted' WHERE id = ?",
            (now_iso, lead_id),
        )
        conn.execute(
            "INSERT INTO audit_logs (id, entity_type, entity_id, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (
                f"aud-{uuid.uuid4().hex[:8]}",
                "interaction",
                interaction_id,
                "OUTREACH_RECORDED",
                f"Lead={lead_id}; Channel={payload.channel}",
                now_iso,
            ),
        )

    return {"id": interaction_id, "leadId": lead_id, "channel": payload.channel, "createdAt": now_iso}


@app.get("/api/analytics")
def get_analytics(
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    rows = conn.execute("SELECT * FROM leads").fetchall()
    leads = [serialize_lead(r, settings.stalled_days_threshold) for r in rows]
    reps = conn.execute("SELECT * FROM sales_reps").fetchall()

    total = len(leads)
    qualified = sum(1 for l in leads if l["status"] in ("Hot Lead", "Qualified", "Accepted"))
    pending_approval = sum(1 for l in leads if l["approvalStatus"] != "Approved")
    accepted = sum(1 for l in leads if l["status"] == "Accepted")
    overdue = sum(1 for l in leads if l["isOverdue"])
    stalled = sum(1 for l in leads if l["stalledReason"] is not None)
    unread_alerts = conn.execute("SELECT COUNT(*) FROM notifications WHERE is_read = 0").fetchone()[0]

    territories = ["Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Chennai"]
    territory_data = [
        {
            "territory": t,
            "leads": sum(1 for l in leads if l["territory"] == t),
            "converted": sum(1 for l in leads if l["territory"] == t and l["status"] == "Accepted"),
        }
        for t in territories
    ]

    rep_workload = [
        {
            "name": r["name"].split(" ")[0],
            "fullName": r["name"],
            "leads": sum(1 for l in leads if l["assignedRepId"] == r["id"]),
        }
        for r in reps
    ]

    return {
        "kpis": {
            "total": total,
            "qualified": qualified,
            "pendingApproval": pending_approval,
            "accepted": accepted,
            "overdueFollowUps": overdue,
            "stalledOpportunities": stalled,
            "unreadAlerts": unread_alerts,
        },
        "territoryData": territory_data,
        "repWorkload": rep_workload,
    }


@app.post("/api/auth/login")
def executive_login(payload: ExecutiveLoginRequest, settings: Settings = Depends(get_settings)):
    email_match = hmac.compare_digest(payload.email.strip().lower(), settings.executive_email)
    password_match = hmac.compare_digest(payload.password, settings.executive_password)
    if not (email_match and password_match):
        raise HTTPException(
            status_code=401,
            detail="Invalid executive credentials. Access restricted to authorized executives.",
        )
    token = _create_executive_token(settings.executive_email, settings)
    return {
        "authenticated": True,
        "role": "Executive",
        "email": settings.executive_email,
        "name": "Aetheris Executive",
        "token": token,
    }


@app.post("/api/auth/demo-login")
def executive_demo_login(settings: Settings = Depends(get_settings)):
    if not settings.enable_demo_login:
        raise HTTPException(
            status_code=403,
            detail="Demo login is disabled in this environment.",
        )
    token = _create_executive_token(settings.executive_email, settings)
    return {
        "authenticated": True,
        "role": "Executive",
        "email": settings.executive_email,
        "name": "Aetheris Executive",
        "token": token,
    }

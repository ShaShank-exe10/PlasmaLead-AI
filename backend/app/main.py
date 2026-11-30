import base64
from contextlib import asynccontextmanager
import csv
from datetime import datetime, timezone
import hashlib
import hmac
import io
import json
import re
import time
from typing import Dict, List, Optional
import uuid

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from .ai_service import extract_lead_from_text, generate_lead_brief, get_ai_usage_stats
from .config import Settings, get_settings
from .db import get_connection_for_settings, init_db_for_settings
from .domain import (
    assign_rep,
    compute_ai_score,
    compute_ai_score_explained,
    evaluate_outreach_policy,
    generate_ai_reason,
    recommend_rep_assignment,
    serialize_lead,
)
from .schemas import (
    CsvImportRequest,
    ExecutiveLoginRequest,
    ExtractRequest,
    ExtractionDraft,
    InteractionCreate,
    LeadBriefResponse,
    LeadCreate,
    LeadUpdate,
    ReassignRequest,
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    init_db_for_settings(settings)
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
    conn = get_connection_for_settings(settings)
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


def _load_contexts(conn) -> tuple[Dict[str, int], Dict[str, int]]:
    int_rows = conn.execute(
        "SELECT lead_id, COUNT(*) AS cnt FROM interactions GROUP BY lead_id"
    ).fetchall()
    interaction_counts = {r["lead_id"]: r["cnt"] for r in int_rows}
    rep_rows = conn.execute("SELECT id, active_leads FROM sales_reps").fetchall()
    rep_loads = {r["id"]: r["active_leads"] for r in rep_rows}
    return interaction_counts, rep_loads


def _serialize_all_leads(conn, settings: Settings, order_by: str = "ai_score DESC, submitted_at DESC") -> List[dict]:
    rows = conn.execute(f"SELECT * FROM leads ORDER BY {order_by}").fetchall()
    int_counts, rep_loads = _load_contexts(conn)
    return [
        serialize_lead(
            r,
            stalled_days_threshold=settings.stalled_days_threshold,
            interaction_count=int_counts.get(r["id"], 0),
            rep_active_leads=rep_loads.get(r["assigned_rep_id"], 0),
        )
        for r in rows
    ]


def _sync_stalled_notifications(conn, leads: List[dict]) -> int:
    """Create idempotent notifications for stalled opportunities without duplicates."""
    now_iso = _utc_now()
    created = 0
    with conn:
        for lead in leads:
            if lead.get("stalledReason") and lead.get("assignedRepId"):
                msg = (
                    f"Stalled opportunity alert: {lead['orgName']} — {lead['stalledReason']} "
                    f"({lead.get('recoveryPriority', 'Medium')} priority)."
                )
                cur = conn.execute(
                    """
                    INSERT OR IGNORE INTO notifications (
                        id, rep_id, lead_id, event_type, message, is_read, created_at
                    ) VALUES (?, ?, ?, 'STALLED_OPPORTUNITY', ?, 0, ?)
                    """,
                    (
                        f"notif-{uuid.uuid4().hex[:8]}",
                        lead["assignedRepId"],
                        lead["id"],
                        msg,
                        now_iso,
                    ),
                )
                created += cur.rowcount
    return created


@app.get("/api/leads")
def list_leads(
    search: Optional[str] = Query(default=None),
    territory: Optional[str] = Query(default=None),
    risk_level: Optional[str] = Query(default=None),
    lead_source: Optional[str] = Query(default=None),
    stalled_only: bool = Query(default=False),
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    leads = _serialize_all_leads(conn, settings)

    if search:
        q = search.lower().strip()
        leads = [
            l
            for l in leads
            if q in l["orgName"].lower()
            or q in l["territory"].lower()
            or q in l["therapeuticArea"].lower()
            or q in l.get("leadSource", "").lower()
        ]
    if territory:
        leads = [l for l in leads if l["territory"] == territory]
    if risk_level:
        leads = [l for l in leads if l.get("opportunityRiskLevel") == risk_level]
    if lead_source:
        leads = [l for l in leads if l.get("leadSource") == lead_source]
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
    score, breakdown, _ = compute_ai_score_explained(data)
    ai_reason = generate_ai_reason(data, score)
    rep_rec = recommend_rep_assignment(
        conn,
        payload.territory,
        payload.therapeuticArea,
        product_interest=payload.productInterest or "",
        org_name=payload.orgName.strip(),
    )
    rep = rep_rec.get("recommendedRepRow")
    rep_id = rep["id"] if rep else None
    assignment_reasoning = rep_rec.get("assignmentReasoning", "")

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
                score_breakdown_json, lead_source, assignment_reasoning, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
                payload.leadSource or "Website Enquiry",
                assignment_reasoning,
                payload.notes or "",
            ),
        )
        conn.execute(
            "INSERT INTO audit_logs (id, entity_type, entity_id, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (
                f"aud-{uuid.uuid4().hex[:8]}",
                "lead",
                lead_id,
                "CREATED",
                f"Score={score}; AssignedRep={rep_id}; Source={payload.leadSource}",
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
    if payload.leadSource is not None:
        updates.append("lead_source = ?")
        params.append(payload.leadSource)
    if payload.notes is not None:
        updates.append("notes = ?")
        params.append(payload.notes)
    if payload.assignedRepId is not None:
        rep_row = conn.execute("SELECT id FROM sales_reps WHERE id = ?", (payload.assignedRepId,)).fetchone()
        if not rep_row:
            raise HTTPException(status_code=404, detail="Assigned representative not found")
        updates.append("assigned_rep_id = ?")
        params.append(payload.assignedRepId)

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

    int_counts, rep_loads = _load_contexts(conn)
    lead = serialize_lead(
        row,
        stalled_days_threshold=settings.stalled_days_threshold,
        interaction_count=int_counts.get(row["id"], 0),
        rep_active_leads=rep_loads.get(row["assigned_rep_id"], 0),
    )
    rep = None
    if lead["assignedRepId"]:
        rep = conn.execute(
            "SELECT name, active_leads FROM sales_reps WHERE id = ?", (lead["assignedRepId"],)
        ).fetchone()
    policy = evaluate_outreach_policy(lead)
    return await generate_lead_brief(
        lead,
        rep["name"] if rep else None,
        policy,
        settings,
        rep_active_leads=rep["active_leads"] if rep else 0,
    )


@app.get("/api/leads/{lead_id}/recommendation")
def get_lead_recommendation(
    lead_id: str,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    row = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Lead not found")
    int_counts, rep_loads = _load_contexts(conn)
    lead = serialize_lead(
        row,
        stalled_days_threshold=settings.stalled_days_threshold,
        interaction_count=int_counts.get(row["id"], 0),
        rep_active_leads=rep_loads.get(row["assigned_rep_id"], 0),
    )
    rec = recommend_rep_assignment(
        conn,
        lead["territory"],
        lead["therapeuticArea"],
        product_interest=lead.get("productInterest", ""),
        org_name=lead["orgName"],
        current_rep_id=lead.get("assignedRepId"),
    )
    return {
        "leadId": lead_id,
        "recommendedRep": rec["recommendedRep"],
        "matchScore": rec["matchScore"],
        "assignmentReasoning": rec["assignmentReasoning"],
        "matchingFactors": rec["matchingFactors"],
        "alternativeReps": rec["alternativeReps"],
    }


@app.post("/api/leads/{lead_id}/reassign")
def reassign_lead(
    lead_id: str,
    payload: ReassignRequest,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    lead = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    rep = conn.execute("SELECT * FROM sales_reps WHERE id = ?", (payload.repId,)).fetchone()
    if not rep:
        raise HTTPException(status_code=404, detail="Target sales representative not found")

    old_rep_id = lead["assigned_rep_id"]
    now_iso = _utc_now()
    reason_text = payload.reason.strip() or f"Reassigned by executive to {rep['name']} ({rep['territory']})."
    with conn:
        conn.execute(
            "UPDATE leads SET assigned_rep_id = ?, assignment_reasoning = ?, last_activity_at = ? WHERE id = ?",
            (rep["id"], reason_text, now_iso, lead_id),
        )
        if old_rep_id != rep["id"]:
            if old_rep_id:
                conn.execute(
                    "UPDATE sales_reps SET active_leads = MAX(0, active_leads - 1) WHERE id = ?",
                    (old_rep_id,),
                )
            conn.execute(
                "UPDATE sales_reps SET active_leads = active_leads + 1 WHERE id = ?",
                (rep["id"],),
            )
        conn.execute(
            "INSERT INTO audit_logs (id, entity_type, entity_id, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (
                f"aud-{uuid.uuid4().hex[:8]}",
                "lead",
                lead_id,
                "REASSIGNED",
                f"From={old_rep_id}; To={rep['id']}; Reason={reason_text}",
                now_iso,
            ),
        )

    updated = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
    return serialize_lead(updated, settings.stalled_days_threshold)


@app.get("/api/leads/import-template")
def download_csv_template():
    sample_csv = (
        "orgName,orgType,therapeuticArea,productInterest,orderPotential,intent,territory,email,phone,consent,leadSource,followUpDate\n"
        "\"[SYNTHETIC DEMO] Manipal Oncology Center\",Hospital,Oncology,OncoPrime-X,₹25L+/month,Bulk Quotation,Bengaluru,oncology.demo@example.in,9845011223,true,Conference & Exhibition,2026-12-05\n"
        "\"[SYNTHETIC DEMO] Metro Care Diagnostics\",Diagnostic Lab,Diagnostics,RapidPath-CRP,₹5L–15L/month,Demo Request,Mumbai,labs.demo@example.in,9820199887,true,CSV Import,2026-12-06\n"
    )
    return PlainTextResponse(
        content=sample_csv,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=pharmalead_import_template.csv"},
    )


@app.post("/api/leads/import-csv")
def import_leads_csv(
    payload: CsvImportRequest,
    conn=Depends(get_db),
    settings: Settings = Depends(get_settings),
    _exec=Depends(require_executive),
):
    if not payload.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported for bulk import.")

    reader = csv.DictReader(io.StringIO(payload.csvContent.strip()))
    required_cols = {"orgName", "orgType", "therapeuticArea", "orderPotential", "intent", "territory", "email"}
    if not reader.fieldnames or not required_cols.issubset(set(f.strip() for f in reader.fieldnames if f)):
        missing = sorted(required_cols - set(reader.fieldnames or []))
        raise HTTPException(
            status_code=400,
            detail=f"CSV is missing required column(s): {', '.join(missing)}",
        )

    existing_orgs = {
        r["org_name"].strip().lower()
        for r in conn.execute("SELECT org_name FROM leads").fetchall()
    }
    seen_in_file = set()

    preview_rows: List[dict] = []
    errors: List[dict] = []
    duplicates: List[dict] = []
    imported_leads: List[dict] = []
    email_re = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    total_rows = 0

    for idx, raw_row in enumerate(reader, start=2):
        total_rows += 1
        row = {k.strip(): (v or "").strip() for k, v in raw_row.items() if k}
        missing_vals = [col for col in required_cols if not row.get(col)]
        if missing_vals:
            errors.append({"row": idx, "orgName": row.get("orgName", ""), "error": f"Missing required field(s): {', '.join(sorted(missing_vals))}"})
            continue

        if not email_re.match(row["email"]):
            errors.append({"row": idx, "orgName": row["orgName"], "error": f"Invalid email format: {row['email']}"})
            continue

        consent_raw = row.get("consent", "false").lower()
        consent_val = consent_raw in ("1", "true", "yes", "y")
        org_key = row["orgName"].lower()
        is_dup = org_key in existing_orgs or org_key in seen_in_file
        if is_dup and not payload.allowDuplicates:
            duplicates.append({"row": idx, "orgName": row["orgName"], "reason": "Organization already exists in CRM or earlier in CSV"})
            continue

        seen_in_file.add(org_key)
        lead_source = row.get("leadSource") or payload.defaultLeadSource or "CSV Import"
        lead_data = {
            "orgName": row["orgName"],
            "orgType": row["orgType"],
            "therapeuticArea": row["therapeuticArea"],
            "productInterest": row.get("productInterest", ""),
            "orderPotential": row["orderPotential"],
            "intent": row["intent"],
            "territory": row["territory"],
            "email": row["email"],
            "phone": row.get("phone", ""),
            "consent": consent_val,
            "leadSource": lead_source,
            "followUpDate": row.get("followUpDate") or None,
        }
        # Deterministic scoring & rep matching ONLY (zero OpenRouter calls during bulk import)
        score, breakdown, _ = compute_ai_score_explained(lead_data)
        ai_reason = generate_ai_reason(lead_data, score)
        rep_rec = recommend_rep_assignment(
            conn,
            lead_data["territory"],
            lead_data["therapeuticArea"],
            product_interest=lead_data["productInterest"],
            org_name=lead_data["orgName"],
        )
        rep = rep_rec.get("recommendedRepRow")
        rep_id = rep["id"] if rep else None

        status = (
            "Hot Lead" if score >= 80
            else "Qualified" if score >= 65
            else "In Review" if score >= 50
            else "Pending"
        )
        preview_item = {
            "row": idx,
            **lead_data,
            "aiScore": score,
            "status": status,
            "assignedRepId": rep_id,
            "assignedRepName": rep["name"] if rep else "Unassigned",
            "assignmentReasoning": rep_rec.get("assignmentReasoning", ""),
            "breakdown": breakdown,
            "aiReason": ai_reason,
        }
        preview_rows.append(preview_item)

    if not payload.previewOnly and preview_rows:
        now_iso = _utc_now()
        batch_id = f"imp-{uuid.uuid4().hex[:8]}"
        with conn:
            for item in preview_rows:
                lead_id = f"l-{uuid.uuid4().hex[:8]}"
                conn.execute(
                    """
                    INSERT INTO leads (
                        id, org_name, org_type, therapeutic_area, product_interest,
                        order_potential, intent, territory, email, phone, ai_score,
                        assigned_rep_id, status, approval_status, ai_reason,
                        submitted_at, follow_up_date, last_activity_at, consent,
                        score_breakdown_json, lead_source, assignment_reasoning, notes
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Approval', ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        lead_id,
                        item["orgName"],
                        item["orgType"],
                        item["therapeuticArea"],
                        item["productInterest"],
                        item["orderPotential"],
                        item["intent"],
                        item["territory"],
                        item["email"],
                        item["phone"],
                        item["aiScore"],
                        item["assignedRepId"],
                        item["status"],
                        item["aiReason"],
                        now_iso,
                        item["followUpDate"],
                        now_iso,
                        1 if item["consent"] else 0,
                        json.dumps(item["breakdown"]),
                        item["leadSource"],
                        item["assignmentReasoning"],
                        f"Imported via CSV batch {batch_id}",
                    ),
                )
                row_db = conn.execute("SELECT * FROM leads WHERE id = ?", (lead_id,)).fetchone()
                imported_leads.append(serialize_lead(row_db, settings.stalled_days_threshold))

            conn.execute(
                """
                INSERT INTO import_batches (
                    id, filename, lead_source, total_rows, imported_count, skipped_duplicates, error_count, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    batch_id,
                    payload.filename,
                    payload.defaultLeadSource,
                    total_rows,
                    len(imported_leads),
                    len(duplicates),
                    len(errors),
                    now_iso,
                ),
            )
            conn.execute(
                "INSERT INTO audit_logs (id, entity_type, entity_id, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (
                    f"aud-{uuid.uuid4().hex[:8]}",
                    "import_batch",
                    batch_id,
                    "CSV_IMPORTED",
                    f"File={payload.filename}; Imported={len(imported_leads)}; Duplicates={len(duplicates)}; Errors={len(errors)}",
                    now_iso,
                ),
            )

    return {
        "previewOnly": payload.previewOnly,
        "filename": payload.filename,
        "totalRows": total_rows,
        "validCount": len(preview_rows),
        "importedCount": len(imported_leads),
        "skippedDuplicates": len(duplicates),
        "errorCount": len(errors),
        "previewRows": preview_rows,
        "duplicates": duplicates,
        "errors": errors,
        "importedLeads": imported_leads,
    }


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
    leads = _serialize_all_leads(conn, settings)
    _sync_stalled_notifications(conn, leads)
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

    source_counts: Dict[str, int] = {}
    for l in leads:
        src = l.get("leadSource") or "Website Enquiry"
        source_counts[src] = source_counts.get(src, 0) + 1
    source_distribution = [{"source": k, "count": v} for k, v in sorted(source_counts.items(), key=lambda x: -x[1])]

    risk_distribution = [
        {"risk": level, "count": sum(1 for l in leads if l.get("opportunityRiskLevel") == level)}
        for level in ("Low", "Medium", "High", "Critical")
    ]
    conversion_distribution = [
        {"bucket": "High (70-95%)", "count": sum(1 for l in leads if l.get("conversionLikelihood", 0) >= 70)},
        {"bucket": "Moderate (45-69%)", "count": sum(1 for l in leads if 45 <= l.get("conversionLikelihood", 0) < 70)},
        {"bucket": "Early/At-Risk (<45%)", "count": sum(1 for l in leads if l.get("conversionLikelihood", 0) < 45)},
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
        "sourceDistribution": source_distribution,
        "riskDistribution": risk_distribution,
        "conversionDistribution": conversion_distribution,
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

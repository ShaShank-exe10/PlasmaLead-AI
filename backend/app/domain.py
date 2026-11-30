from datetime import date, datetime, timezone
import json
import sqlite3
from typing import Any, Dict, List, Optional, Tuple


ORG_TYPE_SCORES = {
    "Hospital": 20,
    "Distributor": 16,
    "Diagnostic Lab": 14,
    "Clinic": 10,
    "HCP": 8,
}
INTENT_SCORES = {
    "Bulk Quotation": 12,
    "Demo Request": 10,
    "Product Inquiry": 7,
}
POTENTIAL_SCORES = {
    "₹25L+/month": 20,
    "₹15L–25L/month": 16,
    "₹5L–15L/month": 12,
    "< ₹5L/month": 6,
}
AREA_SCORES = {
    "Oncology": 18,
    "Cardiology": 18,
    "Vaccines": 14,
    "Anti-Infectives": 14,
    "Diagnostics": 12,
}

OPEN_STATUSES = {"Hot Lead", "Qualified", "In Review", "Pending"}


def compute_ai_score(data: Dict[str, Any]) -> Tuple[int, Dict[str, int]]:
    breakdown = {
        "orgType": ORG_TYPE_SCORES.get(data.get("orgType", ""), 8),
        "productInterest": AREA_SCORES.get(data.get("therapeuticArea", ""), 10),
        "businessPotential": POTENTIAL_SCORES.get(data.get("orderPotential", ""), 6),
        "engagement": 12 if data.get("phone") else 10,
        "intent": INTENT_SCORES.get(data.get("intent", ""), 7),
        "territory": 7 if data.get("territory") else 4,
        "history": 3,
    }
    total = min(sum(breakdown.values()), 100)
    return total, breakdown


def generate_ai_reason(data: Dict[str, Any], score: int) -> str:
    org_type = data.get("orgType", "Organization")
    area = data.get("therapeuticArea", "Life Sciences")
    intent = data.get("intent", "Inquiry")
    if score >= 85:
        return f"High-value {org_type} with strong {area} alignment. {intent} signals genuine purchasing authority."
    if score >= 70:
        return f"Qualified {org_type} with solid product-specialty fit. {intent} indicates active evaluation stage."
    if score >= 55:
        return f"Moderate-potential {org_type}. Territory match confirmed. Nurture recommended before escalation."
    return f"Early-stage inquiry from {org_type}. Low immediate potential; long-term relationship opportunity."


def assign_rep(conn: sqlite3.Connection, territory: str, therapeutic_area: str) -> Optional[sqlite3.Row]:
    reps = conn.execute("SELECT * FROM sales_reps").fetchall()
    if not reps:
        return None
    territory_matches = [r for r in reps if r["territory"] == territory]
    pool = territory_matches or reps
    area_matches = [
        r for r in pool if therapeutic_area in json.loads(r["specialty_json"])
    ]
    candidates = area_matches or pool
    return min(candidates, key=lambda r: r["active_leads"])


def evaluate_outreach_policy(lead: Dict[str, Any]) -> Dict[str, Any]:
    """Deterministic compliance and approval policy gate. Gemini cannot override this."""
    if not lead.get("consent"):
        return {
            "contactAllowed": False,
            "allowedChannels": [],
            "allowedInternalActions": [
                "Log internal compliance review",
                "Request B2B consent verification via inbound portal",
                "Assign territory account research only",
            ],
            "policyReason": "Outreach blocked: Mandatory B2B data privacy consent is missing or withdrawn.",
        }

    if lead.get("approvalStatus") != "Approved":
        return {
            "contactAllowed": False,
            "allowedChannels": [],
            "allowedInternalActions": [
                "Approve lead assignment",
                "Review AI brief internally",
                "Verify duplicate records",
            ],
            "policyReason": "Outreach blocked: Lead assignment requires manager approval before external contact.",
        }

    return {
        "contactAllowed": True,
        "allowedChannels": ["Email", "Phone", "Virtual Demo"],
        "allowedInternalActions": [
            "Schedule discovery call",
            "Prepare custom bulk pricing deck",
            "Log outreach interaction",
        ],
        "policyReason": "Permitted: Verified B2B consent and approved assignment.",
    }


def compute_follow_up_and_stalled(
    lead_row: sqlite3.Row,
    stalled_days_threshold: int = 7,
    today: Optional[date] = None,
) -> Dict[str, Any]:
    now_dt = datetime.now(timezone.utc)
    ref_date = today or now_dt.date()

    follow_up_str = lead_row["follow_up_date"]
    is_due = False
    is_overdue = False
    stalled_reason: Optional[str] = None

    if follow_up_str:
        try:
            f_date = date.fromisoformat(follow_up_str[:10])
            if f_date == ref_date:
                is_due = True
            elif f_date < ref_date and lead_row["status"] in OPEN_STATUSES:
                is_overdue = True
                stalled_reason = f"Overdue follow-up (due {f_date.isoformat()})"
        except ValueError:
            pass

    if not stalled_reason and lead_row["status"] in OPEN_STATUSES:
        last_act_str = lead_row["last_activity_at"]
        try:
            last_act = datetime.fromisoformat(last_act_str.replace("Z", "+00:00"))
            days_inactive = (now_dt - last_act).days
            if days_inactive > stalled_days_threshold:
                stalled_reason = (
                    f"Inactive for {days_inactive} days (threshold: {stalled_days_threshold} days)"
                )
        except ValueError:
            pass

    return {
        "isDue": is_due,
        "isOverdue": is_overdue,
        "stalledReason": stalled_reason,
    }


def serialize_lead(row: sqlite3.Row, stalled_days_threshold: int = 7) -> Dict[str, Any]:
    flags = compute_follow_up_and_stalled(row, stalled_days_threshold=stalled_days_threshold)
    return {
        "id": row["id"],
        "orgName": row["org_name"],
        "orgType": row["org_type"],
        "therapeuticArea": row["therapeutic_area"],
        "productInterest": row["product_interest"] or "",
        "orderPotential": row["order_potential"],
        "intent": row["intent"],
        "territory": row["territory"],
        "email": row["email"],
        "phone": row["phone"] or "",
        "aiScore": row["ai_score"],
        "assignedRepId": row["assigned_rep_id"],
        "status": row["status"],
        "approvalStatus": row["approval_status"],
        "aiReason": row["ai_reason"],
        "submittedAt": row["submitted_at"],
        "followUpDate": row["follow_up_date"],
        "lastActivityAt": row["last_activity_at"],
        "consent": bool(row["consent"]),
        "scoreBreakdown": json.loads(row["score_breakdown_json"]),
        **flags,
    }

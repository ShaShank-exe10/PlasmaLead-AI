from datetime import date, datetime, timedelta, timezone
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
SOURCE_BONUS = {
    "Distributor Referral": 2,
    "Conference & Exhibition": 2,
    "Website Enquiry": 1,
    "Manual Executive Entry": 1,
    "AI Text Extraction": 1,
    "Marketing Campaign": 1,
    "CSV Import": 0,
    "Business Card / Document": 1,
}

OPEN_STATUSES = {"Hot Lead", "Qualified", "In Review", "Pending"}
REP_OVERLOAD_THRESHOLD = 7


def compute_ai_score_explained(
    data: Dict[str, Any], interaction_count: int = 0
) -> Tuple[int, Dict[str, int], Dict[str, str]]:
    """Deterministic, repeatable 0-100 lead qualification score with per-factor explanations."""
    org_type = data.get("orgType", "")
    area = data.get("therapeuticArea", "")
    potential = data.get("orderPotential", "")
    intent = data.get("intent", "")
    territory = data.get("territory", "")
    product = (data.get("productInterest") or "").strip()
    source = data.get("leadSource") or "Website Enquiry"

    org_pts = ORG_TYPE_SCORES.get(org_type, 8)
    area_pts = min(18, AREA_SCORES.get(area, 10) + (2 if product and area in ("Diagnostics", "Vaccines", "Anti-Infectives") else 0))
    pot_pts = POTENTIAL_SCORES.get(potential, 6)
    eng_pts = min(15, 8 + (3 if data.get("phone") else 0) + (2 if data.get("followUpDate") else 0) + SOURCE_BONUS.get(source, 0))
    intent_pts = INTENT_SCORES.get(intent, 7)
    terr_pts = 7 if territory else 4
    hist_pts = min(8, 3 + min(interaction_count, 5))

    breakdown = {
        "orgType": org_pts,
        "productInterest": area_pts,
        "businessPotential": pot_pts,
        "engagement": eng_pts,
        "intent": intent_pts,
        "territory": terr_pts,
        "history": hist_pts,
    }
    explanations = {
        "orgType": f"{org_type or 'Other'} contributes {org_pts}/20 based on institutional procurement capacity.",
        "productInterest": f"{area or 'General'}{f' ({product})' if product else ''} contributes {area_pts}/18 based on portfolio priority.",
        "businessPotential": f"Estimated volume '{potential or 'Unspecified'}' contributes {pot_pts}/20.",
        "engagement": f"Contact completeness, follow-up plan, and source ('{source}') contribute {eng_pts}/15.",
        "intent": f"Purchase intent '{intent or 'General'}' contributes {intent_pts}/12.",
        "territory": f"Territory '{territory or 'Unassigned'}' contributes {terr_pts}/7.",
        "history": f"{interaction_count} recorded interaction(s) contribute {hist_pts}/8.",
    }
    total = min(sum(breakdown.values()), 100)
    return total, breakdown, explanations


def compute_ai_score(data: Dict[str, Any]) -> Tuple[int, Dict[str, int]]:
    total, breakdown, _ = compute_ai_score_explained(data)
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


def recommend_rep_assignment(
    conn: sqlite3.Connection,
    territory: str,
    therapeutic_area: str,
    product_interest: str = "",
    org_name: str = "",
    current_rep_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Explainable representative matching using territory, specialty, workload, and prior relationships."""
    reps = conn.execute("SELECT * FROM sales_reps ORDER BY name ASC").fetchall()
    if not reps:
        return {
            "recommendedRep": None,
            "matchScore": 0,
            "assignmentReasoning": "No sales representatives configured in database.",
            "matchingFactors": [],
            "alternativeReps": [],
        }

    # Check if org_name has prior recorded interactions with a rep
    prior_rep_ids = set()
    if org_name:
        rows = conn.execute(
            """
            SELECT DISTINCT i.rep_id
            FROM interactions i
            JOIN leads l ON l.id = i.lead_id
            WHERE LOWER(TRIM(l.org_name)) = LOWER(TRIM(?)) AND i.rep_id IS NOT NULL
            """,
            (org_name,),
        ).fetchall()
        prior_rep_ids = {r["rep_id"] for r in rows}

    scored_reps: List[Dict[str, Any]] = []
    for r in reps:
        specialties = json.loads(r["specialty_json"])
        factors: List[str] = []
        match_score = 0

        if r["territory"] == territory:
            match_score += 45
            factors.append(f"Territory match ({territory})")
        else:
            factors.append(f"Cross-territory fallback ({r['territory']})")

        if therapeutic_area in specialties:
            match_score += 30
            factors.append(f"Therapeutic specialty match ({therapeutic_area})")

        if product_interest and therapeutic_area in specialties:
            match_score += 5
            factors.append(f"Portfolio familiarity ({product_interest})")

        active_leads = int(r["active_leads"] or 0)
        if active_leads >= REP_OVERLOAD_THRESHOLD:
            workload_pts = 0
            factors.append(f"High workload caution ({active_leads} active leads)")
        else:
            workload_pts = max(2, 15 - active_leads * 2)
            factors.append(f"Available capacity ({active_leads} active leads)")
        match_score += workload_pts

        if r["id"] in prior_rep_ids or (current_rep_id and r["id"] == current_rep_id):
            match_score += 5
            if r["id"] in prior_rep_ids:
                factors.append("Existing account interaction history")

        scored_reps.append(
            {
                "row": r,
                "id": r["id"],
                "name": r["name"],
                "territory": r["territory"],
                "specialty": specialties,
                "activeLeads": active_leads,
                "avatar": r["avatar"],
                "matchScore": min(match_score, 100),
                "factors": factors,
            }
        )

    scored_reps.sort(key=lambda item: (-item["matchScore"], item["activeLeads"], item["name"]))
    top = scored_reps[0]
    alternatives = [
        {
            "id": item["id"],
            "name": item["name"],
            "territory": item["territory"],
            "specialty": item["specialty"],
            "activeLeads": item["activeLeads"],
            "matchScore": item["matchScore"],
            "factors": item["factors"],
        }
        for item in scored_reps[1:3]
    ]
    reasoning = f"Selected {top['name']} (Match {top['matchScore']}/100): " + "; ".join(top["factors"]) + "."
    return {
        "recommendedRep": {
            "id": top["id"],
            "name": top["name"],
            "territory": top["territory"],
            "specialty": top["specialty"],
            "activeLeads": top["activeLeads"],
            "avatar": top["avatar"],
            "matchScore": top["matchScore"],
        },
        "recommendedRepRow": top["row"],
        "matchScore": top["matchScore"],
        "assignmentReasoning": reasoning,
        "matchingFactors": top["factors"],
        "alternativeReps": alternatives,
    }


def assign_rep(conn: sqlite3.Connection, territory: str, therapeutic_area: str) -> Optional[sqlite3.Row]:
    rec = recommend_rep_assignment(conn, territory, therapeutic_area)
    return rec.get("recommendedRepRow")


def evaluate_outreach_policy(lead: Dict[str, Any]) -> Dict[str, Any]:
    """Deterministic compliance and approval policy gate. External AI cannot override this."""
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
    stalled_category: Optional[str] = None
    recovery_priority = "Low"
    recovery_actions: List[str] = []

    days_inactive = 0
    last_act_str = lead_row["last_activity_at"]
    if last_act_str:
        try:
            last_act = datetime.fromisoformat(last_act_str.replace("Z", "+00:00"))
            days_inactive = max(0, (now_dt - last_act).days)
        except ValueError:
            days_inactive = 0

    status = lead_row["status"]
    approval_status = lead_row["approval_status"]

    if follow_up_str:
        try:
            f_date = date.fromisoformat(follow_up_str[:10])
            if f_date == ref_date:
                is_due = True
            elif f_date < ref_date and status in OPEN_STATUSES:
                is_overdue = True
                overdue_days = (ref_date - f_date).days
                stalled_category = "Overdue Follow-Up"
                stalled_reason = f"Overdue follow-up by {overdue_days} day(s) (due {f_date.isoformat()})"
                recovery_priority = "Critical" if overdue_days >= 5 else "High"
                recovery_actions = [
                    "Reschedule follow-up within 24 hours",
                    "Review territory rep capacity and engagement blockers",
                ]
        except ValueError:
            pass

    if not stalled_reason and status in OPEN_STATUSES and days_inactive > stalled_days_threshold:
        stalled_category = "Engagement Inactivity"
        stalled_reason = f"Inactive for {days_inactive} days (threshold: {stalled_days_threshold} days)"
        recovery_priority = "High" if days_inactive >= stalled_days_threshold + 5 else "Medium"
        recovery_actions = [
            "Trigger reactivation check-in with updated product dossier",
            "Verify decision-maker availability",
        ]

    if not stalled_reason and status in OPEN_STATUSES and approval_status != "Approved" and days_inactive >= 2:
        stalled_category = "Pending Approval Delay"
        stalled_reason = f"Pending executive approval for {days_inactive} days"
        recovery_priority = "High" if lead_row["ai_score"] >= 80 else "Medium"
        recovery_actions = [
            "Complete executive lead assignment approval",
            "Notify assigned representative once approved",
        ]

    return {
        "isDue": is_due,
        "isOverdue": is_overdue,
        "daysSinceLastActivity": days_inactive,
        "stalledReason": stalled_reason,
        "stalledCategory": stalled_category,
        "recoveryPriority": recovery_priority if stalled_reason else "Low",
        "recoveryActions": recovery_actions,
    }


def estimate_conversion_likelihood(
    lead: Dict[str, Any],
    interaction_count: int = 0,
) -> Dict[str, Any]:
    """
    Deterministic, bounded heuristic estimating progression likelihood (5%-95%).
    Explicitly labeled as a heuristic estimate rather than a calibrated statistical probability.
    """
    score = int(lead.get("aiScore", 50))
    intent = lead.get("intent", "")
    potential = lead.get("orderPotential", "")
    status = lead.get("status", "Pending")
    approval_status = lead.get("approvalStatus", "Pending Approval")
    consent = bool(lead.get("consent"))
    days_inactive = int(lead.get("daysSinceLastActivity", 0))
    is_overdue = bool(lead.get("isOverdue"))
    stalled_reason = lead.get("stalledReason")

    positive: List[str] = []
    negative: List[str] = []
    suggestions: List[str] = []

    # Base derived conservatively from lead quality score
    estimate = round(score * 0.55)
    if score >= 80:
        positive.append(f"Strong qualification score ({score}/100)")
    elif score < 60:
        negative.append(f"Moderate/low qualification score ({score}/100)")

    # Intent signal
    if intent == "Bulk Quotation":
        estimate += 14
        positive.append("High-intent Bulk Quotation request (+14%)")
    elif intent == "Demo Request":
        estimate += 10
        positive.append("Active Demo Request evaluation (+10%)")
    else:
        estimate += 4

    # Commercial scale
    if potential == "₹25L+/month":
        estimate += 8
        positive.append("Enterprise volume tier ₹25L+/month (+8%)")
    elif potential == "₹15L–25L/month":
        estimate += 5
        positive.append("Mid-high volume tier ₹15L–25L/month (+5%)")

    # Stage & interaction history
    if status == "Accepted":
        estimate += 18
        positive.append("Engaged / Accepted stage with active outreach (+18%)")
    elif status == "Hot Lead":
        estimate += 8
        positive.append("Hot Lead priority tier (+8%)")

    if interaction_count > 0:
        bonus = min(interaction_count * 5, 12)
        estimate += bonus
        positive.append(f"{interaction_count} recorded sales interaction(s) (+{bonus}%)")
    else:
        negative.append("No recorded follow-up interactions yet")
        suggestions.append("Log initial qualified outreach after compliance approval")

    # Compliance & approval readiness
    if consent:
        estimate += 5
        positive.append("Verified B2B compliance consent (+5%)")
    else:
        estimate -= 18
        negative.append("Missing B2B compliance consent (-18%)")
        suggestions.append("Obtain mandatory B2B privacy & outreach consent")

    if approval_status == "Approved":
        estimate += 7
        positive.append("Executive assignment approved (+7%)")
    else:
        estimate -= 10
        negative.append("Awaiting executive assignment approval (-10%)")
        suggestions.append("Approve lead assignment to unlock external outreach")

    # Decay & stalled penalties
    if is_overdue:
        estimate -= 15
        negative.append("Overdue follow-up date (-15%)")
        suggestions.append("Reschedule overdue follow-up immediately")
    elif days_inactive > 7:
        estimate -= 12
        negative.append(f"Inactivity decay: {days_inactive} days since last activity (-12%)")
        suggestions.append("Send reactivation follow-up or reassign if rep is overloaded")
    elif stalled_reason:
        estimate -= 8
        negative.append(f"Stalled indicator: {stalled_reason} (-8%)")

    bounded = max(5, min(95, int(estimate)))

    if not consent or is_overdue or bounded < 35:
        risk_level = "Critical" if (is_overdue and not consent) or bounded < 25 else "High"
    elif stalled_reason or approval_status != "Approved" or bounded < 60:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    if not suggestions:
        suggestions.append("Proceed with scheduled discovery/quotation follow-up")

    explanation = (
        f"Bounded heuristic estimate of {bounded}% ({risk_level} risk) based on qualification score ({score}/100), "
        f"intent ({intent}), stage ({status}), {interaction_count} logged interaction(s), "
        f"and compliance/activity signals. Not a statistically calibrated probability."
    )

    return {
        "conversionLikelihood": bounded,
        "opportunityRiskLevel": risk_level,
        "positiveFactors": positive,
        "negativeFactors": negative,
        "explanation": explanation,
        "suggestedImprovements": suggestions,
        "isHeuristicEstimate": True,
        "methodologyLabel": "Bounded Heuristic Estimate (Non-Statistical)",
    }


def build_deterministic_nba(
    lead: Dict[str, Any],
    rep_name: Optional[str],
    policy: Dict[str, Any],
    rep_active_leads: int = 0,
    today: Optional[date] = None,
) -> Dict[str, Any]:
    """Deterministic, compliance-enforced Next-Best-Action recommendation."""
    ref_date = today or datetime.now(timezone.utc).date()
    restrictions: List[str] = []
    if not lead.get("consent"):
        restrictions.append("B2B consent missing: external outreach prohibited")
    if lead.get("approvalStatus") != "Approved":
        restrictions.append("Executive approval pending: external contact blocked")

    if not lead.get("consent"):
        action = "Obtain customer consent"
        reason = "Mandatory B2B data privacy consent is missing; external outreach is blocked by policy."
        channel = "Internal Review Only"
        follow_up = (ref_date + timedelta(days=2)).isoformat()
        priority = "High"
    elif lead.get("approvalStatus") != "Approved":
        action = "Request executive approval"
        reason = "Lead assignment requires executive approval before the representative can initiate contact."
        channel = "Internal Review Only"
        follow_up = (ref_date + timedelta(days=1)).isoformat()
        priority = "Critical" if lead.get("aiScore", 0) >= 80 else "High"
    elif rep_active_leads >= REP_OVERLOAD_THRESHOLD:
        action = "Reassign an overloaded representative"
        reason = f"Assigned rep {rep_name or 'current rep'} currently manages {rep_active_leads} active leads."
        channel = "Internal Review Only"
        follow_up = (ref_date + timedelta(days=1)).isoformat()
        priority = "High"
    elif lead.get("stalledReason"):
        action = "Review a stalled opportunity"
        reason = f"Opportunity flagged: {lead['stalledReason']}. Immediate recovery check-in needed."
        channel = "Phone" if "Phone" in policy["allowedChannels"] else "Email"
        follow_up = (ref_date + timedelta(days=1)).isoformat()
        priority = lead.get("recoveryPriority") or "High"
    elif not lead.get("productInterest") or not lead.get("phone"):
        action = "Request missing business information"
        reason = "Missing product specification or direct phone contact; gather details to refine pricing."
        channel = "Email"
        follow_up = (ref_date + timedelta(days=2)).isoformat()
        priority = "Medium"
    elif lead.get("intent") == "Bulk Quotation":
        action = "Respond to a quotation request"
        reason = f"High-intent bulk quotation for {lead.get('productInterest') or lead['therapeuticArea']} ({lead.get('orderPotential')})."
        channel = "Email"
        follow_up = (ref_date + timedelta(days=1)).isoformat()
        priority = "Critical" if lead.get("aiScore", 0) >= 85 else "High"
    elif lead.get("intent") == "Demo Request":
        action = "Arrange a product demonstration"
        reason = f"Prospect requested a product demonstration for {lead.get('productInterest') or lead['therapeuticArea']}."
        channel = "Virtual Demo"
        follow_up = (ref_date + timedelta(days=2)).isoformat()
        priority = "High"
    else:
        action = "Schedule a follow-up"
        reason = f"Maintain momentum with {lead['orgName']} on {lead['therapeuticArea']} formulary evaluation."
        channel = "Email"
        follow_up = (ref_date + timedelta(days=3)).isoformat()
        priority = "Medium"

    return {
        "recommendedAction": action,
        "actionReason": reason,
        "recommendedChannel": channel,
        "suggestedFollowUpDate": lead.get("followUpDate") or follow_up,
        "priorityLevel": priority,
        "assignedRepName": rep_name or "Unassigned",
        "opportunityContext": (
            f"{lead['orgName']} ({lead['orgType']}, {lead['territory']}) · "
            f"{lead['therapeuticArea']} · {lead['intent']} · Score {lead['aiScore']}/100"
        ),
        "complianceRestrictions": restrictions or ["None — verified consent & executive approval"],
    }


def serialize_lead(
    row: sqlite3.Row,
    stalled_days_threshold: int = 7,
    interaction_count: int = 0,
    rep_active_leads: int = 0,
) -> Dict[str, Any]:
    flags = compute_follow_up_and_stalled(row, stalled_days_threshold=stalled_days_threshold)
    row_keys = set(row.keys())
    lead_source = row["lead_source"] if "lead_source" in row_keys and row["lead_source"] else "Website Enquiry"
    assignment_reasoning = row["assignment_reasoning"] if "assignment_reasoning" in row_keys else ""
    notes = row["notes"] if "notes" in row_keys else ""

    base = {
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
        "leadSource": lead_source,
        "assignmentReasoning": assignment_reasoning or "",
        "notes": notes or "",
        "interactionCount": interaction_count,
        "scoreBreakdown": json.loads(row["score_breakdown_json"]),
        **flags,
    }
    _, _, score_explanations = compute_ai_score_explained(base, interaction_count=interaction_count)
    conversion = estimate_conversion_likelihood(base, interaction_count=interaction_count)
    base["scoreExplanations"] = score_explanations
    base.update(conversion)
    return base

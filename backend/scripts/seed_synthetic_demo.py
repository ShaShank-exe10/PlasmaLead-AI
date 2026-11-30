"""
Optional & repeatable synthetic demonstration dataset seeder for PharmaLead AI.
- Clearly labels all records as [SYNTHETIC DEMO].
- Never overwrites existing database records (uses INSERT OR IGNORE / id checks).
Usage:
    cd backend
    .\\.venv\\Scripts\\python.exe scripts/seed_synthetic_demo.py
"""
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import get_settings
from app.db import get_connection, init_db
from app.domain import compute_ai_score_explained, generate_ai_reason, recommend_rep_assignment


SYNTHETIC_LEADS = [
    {
        "id": "demo-hosp-01",
        "orgName": "[SYNTHETIC DEMO] Fortis Oncology Wing Bengaluru",
        "orgType": "Hospital",
        "therapeuticArea": "Oncology",
        "productInterest": "OncoPrime-X",
        "orderPotential": "₹25L+/month",
        "intent": "Bulk Quotation",
        "territory": "Bengaluru",
        "email": "demo.fortis@example.in",
        "phone": "9800011101",
        "consent": 1,
        "approvalStatus": "Approved",
        "status": "Hot Lead",
        "leadSource": "Website Enquiry",
        "submittedAt": "2026-11-29T09:00:00Z",
        "followUpDate": "2026-12-03",
        "lastActivityAt": "2026-11-30T10:00:00Z",
    },
    {
        "id": "demo-lab-02",
        "orgName": "[SYNTHETIC DEMO] Suburban Diagnostics Mumbai",
        "orgType": "Diagnostic Lab",
        "therapeuticArea": "Diagnostics",
        "productInterest": "GlycoScan-HbA1c",
        "orderPotential": "₹5L–15L/month",
        "intent": "Demo Request",
        "territory": "Mumbai",
        "email": "demo.suburban@example.in",
        "phone": "9800011102",
        "consent": 1,
        "approvalStatus": "Approved",
        "status": "Qualified",
        "leadSource": "Marketing Campaign",
        "submittedAt": "2026-11-28T11:00:00Z",
        "followUpDate": "2026-12-04",
        "lastActivityAt": "2026-11-29T11:00:00Z",
    },
    {
        "id": "demo-dist-03",
        "orgName": "[SYNTHETIC DEMO] Deccan Pharma Distributors",
        "orgType": "Distributor",
        "therapeuticArea": "Cardiology",
        "productInterest": "CardioShield-AF",
        "orderPotential": "₹25L+/month",
        "intent": "Bulk Quotation",
        "territory": "Hyderabad",
        "email": "demo.deccan@example.in",
        "phone": "9800011103",
        "consent": 1,
        "approvalStatus": "Pending Approval",
        "status": "Hot Lead",
        "leadSource": "Distributor Referral",
        "submittedAt": "2026-11-27T14:00:00Z",
        "followUpDate": "2026-12-02",
        "lastActivityAt": "2026-11-27T14:00:00Z",
    },
    {
        "id": "demo-conf-04",
        "orgName": "[SYNTHETIC DEMO] BioAsia Expo Lead — Care Clinics",
        "orgType": "Clinic",
        "therapeuticArea": "Vaccines",
        "productInterest": "PneumoSure-13",
        "orderPotential": "₹5L–15L/month",
        "intent": "Demo Request",
        "territory": "Chennai",
        "email": "demo.bioasia@example.in",
        "phone": "9800011104",
        "consent": 1,
        "approvalStatus": "Approved",
        "status": "Qualified",
        "leadSource": "Conference & Exhibition",
        "submittedAt": "2026-11-26T16:00:00Z",
        "followUpDate": "2026-12-05",
        "lastActivityAt": "2026-11-29T09:00:00Z",
    },
    {
        "id": "demo-low-05",
        "orgName": "[SYNTHETIC DEMO] Dr. Rao Neighborhood Practice",
        "orgType": "HCP",
        "therapeuticArea": "Anti-Infectives",
        "productInterest": "FlucoZen-150",
        "orderPotential": "< ₹5L/month",
        "intent": "Product Inquiry",
        "territory": "Delhi NCR",
        "email": "demo.drrao@example.in",
        "phone": "",
        "consent": 0,
        "approvalStatus": "Pending Approval",
        "status": "Pending",
        "leadSource": "Marketing Campaign",
        "submittedAt": "2026-11-30T08:00:00Z",
        "followUpDate": "2026-12-08",
        "lastActivityAt": "2026-11-30T08:00:00Z",
    },
    {
        "id": "demo-stalled-06",
        "orgName": "[SYNTHETIC DEMO] MaxHeart Overdue Account",
        "orgType": "Hospital",
        "therapeuticArea": "Cardiology",
        "productInterest": "StatinForce-H",
        "orderPotential": "₹15L–25L/month",
        "intent": "Demo Request",
        "territory": "Delhi NCR",
        "email": "demo.maxheart@example.in",
        "phone": "9800011106",
        "consent": 1,
        "approvalStatus": "Approved",
        "status": "In Review",
        "leadSource": "Website Enquiry",
        "submittedAt": "2026-11-12T10:00:00Z",
        "followUpDate": "2026-11-20",
        "lastActivityAt": "2026-11-14T10:00:00Z",
    },
    {
        "id": "demo-conv-07",
        "orgName": "[SYNTHETIC DEMO] Aster Medcity Converted",
        "orgType": "Hospital",
        "therapeuticArea": "Oncology",
        "productInterest": "CycloMed-R",
        "orderPotential": "₹25L+/month",
        "intent": "Bulk Quotation",
        "territory": "Bengaluru",
        "email": "demo.aster@example.in",
        "phone": "9800011107",
        "consent": 1,
        "approvalStatus": "Approved",
        "status": "Accepted",
        "leadSource": "Conference & Exhibition",
        "submittedAt": "2026-11-20T09:00:00Z",
        "followUpDate": "2026-12-10",
        "lastActivityAt": "2026-11-30T15:00:00Z",
    },
]


def main() -> None:
    settings = get_settings()
    init_db(settings.database_path)
    conn = get_connection(settings.database_path)
    inserted = 0
    skipped = 0
    try:
        with conn:
            for item in SYNTHETIC_LEADS:
                exists = conn.execute("SELECT 1 FROM leads WHERE id = ?", (item["id"],)).fetchone()
                if exists:
                    skipped += 1
                    continue
                score, breakdown, _ = compute_ai_score_explained(item)
                reason = generate_ai_reason(item, score)
                rec = recommend_rep_assignment(
                    conn,
                    item["territory"],
                    item["therapeuticArea"],
                    product_interest=item["productInterest"],
                    org_name=item["orgName"],
                )
                rep_id = rec["recommendedRep"]["id"] if rec.get("recommendedRep") else None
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
                        item["id"],
                        item["orgName"],
                        item["orgType"],
                        item["therapeuticArea"],
                        item["productInterest"],
                        item["orderPotential"],
                        item["intent"],
                        item["territory"],
                        item["email"],
                        item["phone"],
                        score,
                        rep_id,
                        item["status"],
                        item["approvalStatus"],
                        reason,
                        item["submittedAt"],
                        item["followUpDate"],
                        item["lastActivityAt"],
                        item["consent"],
                        json.dumps(breakdown),
                        item["leadSource"],
                        rec.get("assignmentReasoning", ""),
                        "Synthetic demonstration record",
                    ),
                )
                inserted += 1
        print(f"Synthetic seed complete: inserted={inserted}, skipped_existing={skipped}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()

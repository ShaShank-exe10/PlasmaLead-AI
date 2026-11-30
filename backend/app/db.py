import json
from pathlib import Path
import sqlite3
from typing import Iterator


def get_connection(db_path: str) -> sqlite3.Connection:
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: str) -> None:
    conn = get_connection(db_path)
    try:
        with conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS sales_reps (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    territory TEXT NOT NULL,
                    specialty_json TEXT NOT NULL,
                    active_leads INTEGER NOT NULL DEFAULT 0,
                    avatar TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS leads (
                    id TEXT PRIMARY KEY,
                    org_name TEXT NOT NULL,
                    org_type TEXT NOT NULL,
                    therapeutic_area TEXT NOT NULL,
                    product_interest TEXT NOT NULL DEFAULT '',
                    order_potential TEXT NOT NULL,
                    intent TEXT NOT NULL,
                    territory TEXT NOT NULL,
                    email TEXT NOT NULL,
                    phone TEXT NOT NULL DEFAULT '',
                    ai_score INTEGER NOT NULL,
                    assigned_rep_id TEXT REFERENCES sales_reps(id),
                    status TEXT NOT NULL,
                    approval_status TEXT NOT NULL DEFAULT 'Pending Approval',
                    ai_reason TEXT NOT NULL,
                    submitted_at TEXT NOT NULL,
                    follow_up_date TEXT,
                    last_activity_at TEXT NOT NULL,
                    consent INTEGER NOT NULL DEFAULT 0,
                    score_breakdown_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS notifications (
                    id TEXT PRIMARY KEY,
                    rep_id TEXT NOT NULL REFERENCES sales_reps(id),
                    lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
                    event_type TEXT NOT NULL,
                    message TEXT NOT NULL,
                    is_read INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    UNIQUE(lead_id, rep_id, event_type)
                );

                CREATE TABLE IF NOT EXISTS interactions (
                    id TEXT PRIMARY KEY,
                    lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
                    rep_id TEXT REFERENCES sales_reps(id),
                    channel TEXT NOT NULL,
                    notes TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS audit_logs (
                    id TEXT PRIMARY KEY,
                    entity_type TEXT NOT NULL,
                    entity_id TEXT NOT NULL,
                    action TEXT NOT NULL,
                    details TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                """
            )
            # Additive column migration guard for existing databases
            existing_cols = {
                row["name"]
                for row in conn.execute("PRAGMA table_info(leads)").fetchall()
            }
            if "approval_status" not in existing_cols:
                conn.execute(
                    "ALTER TABLE leads ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'Pending Approval'"
                )
            if "follow_up_date" not in existing_cols:
                conn.execute("ALTER TABLE leads ADD COLUMN follow_up_date TEXT")
            if "last_activity_at" not in existing_cols:
                conn.execute(
                    "ALTER TABLE leads ADD COLUMN last_activity_at TEXT NOT NULL DEFAULT '2026-11-28T09:00:00Z'"
                )
        seed_db(conn)
    finally:
        conn.close()


def seed_db(conn: sqlite3.Connection) -> None:
    rep_count = conn.execute("SELECT COUNT(*) FROM sales_reps").fetchone()[0]
    if rep_count == 0:
        reps = [
            ("r1", "Priya Nair", "Bengaluru", json.dumps(["Oncology", "Cardiology"]), 4, "PN"),
            ("r2", "Arjun Mehta", "Mumbai", json.dumps(["Anti-Infectives", "Vaccines"]), 6, "AM"),
            ("r3", "Sneha Reddy", "Hyderabad", json.dumps(["Diagnostics", "Oncology"]), 3, "SR"),
            ("r4", "Ravi Krishnan", "Delhi NCR", json.dumps(["Cardiology", "Anti-Infectives"]), 5, "RK"),
            ("r5", "Divya Sharma", "Chennai", json.dumps(["Vaccines", "Diagnostics"]), 2, "DS"),
        ]
        with conn:
            conn.executemany(
                "INSERT INTO sales_reps (id, name, territory, specialty_json, active_leads, avatar) VALUES (?, ?, ?, ?, ?, ?)",
                reps,
            )

    lead_count = conn.execute("SELECT COUNT(*) FROM leads").fetchone()[0]
    if lead_count == 0:
        leads = [
            (
                "l1",
                "Apollo Hospitals Bengaluru",
                "Hospital",
                "Oncology",
                "OncoPrime-X",
                "₹25L+/month",
                "Bulk Quotation",
                "Bengaluru",
                "procurement@apolloblr.example.in",
                "9900112233",
                94,
                "r1",
                "Hot Lead",
                "Pending Approval",
                "Tier-1 hospital with active oncology dept. High order potential. Territory match.",
                "2026-11-28T09:15:00Z",
                "2026-12-02",
                "2026-11-29T10:00:00Z",
                1,
                json.dumps({"orgType": 20, "productInterest": 18, "businessPotential": 20, "engagement": 15, "intent": 12, "territory": 5, "history": 4}),
            ),
            (
                "l2",
                "Medanta Heart Institute Mumbai",
                "Hospital",
                "Cardiology",
                "CardioShield-AF",
                "₹15L–25L/month",
                "Demo Request",
                "Mumbai",
                "leads@medanta-mum.example.com",
                "9833445566",
                87,
                "r2",
                "Qualified",
                "Approved",
                "Specialized cardiology institute. Product-specialty alignment is excellent.",
                "2026-11-28T11:30:00Z",
                "2026-12-01",
                "2026-11-29T12:00:00Z",
                1,
                json.dumps({"orgType": 18, "productInterest": 18, "businessPotential": 16, "engagement": 14, "intent": 10, "territory": 7, "history": 4}),
            ),
            (
                "l3",
                "Thyrocare Diagnostics Hyderabad",
                "Diagnostic Lab",
                "Diagnostics",
                "GlycoScan-HbA1c",
                "₹5L–15L/month",
                "Product Inquiry",
                "Hyderabad",
                "ops@thyrocare-hyd.example.com",
                "9866778899",
                72,
                "r3",
                "In Review",
                "Approved",
                "Established diagnostic chain. Moderate order size but high volume potential.",
                "2026-11-18T08:00:00Z",
                "2026-11-22",
                "2026-11-19T09:30:00Z",
                1,
                json.dumps({"orgType": 14, "productInterest": 16, "businessPotential": 12, "engagement": 10, "intent": 8, "territory": 7, "history": 5}),
            ),
            (
                "l4",
                "Dr. Lal PathLabs Delhi",
                "Diagnostic Lab",
                "Diagnostics",
                "RapidPath-CRP",
                "₹5L–15L/month",
                "Bulk Quotation",
                "Delhi NCR",
                "b2b@lalpath-del.example.com",
                "9811223344",
                68,
                "r4",
                "Qualified",
                "Approved",
                "High-volume lab chain. Bulk quotation intent signals real purchasing authority.",
                "2026-11-29T10:45:00Z",
                "2026-11-30",
                "2026-11-29T11:00:00Z",
                1,
                json.dumps({"orgType": 14, "productInterest": 14, "businessPotential": 12, "engagement": 8, "intent": 10, "territory": 6, "history": 4}),
            ),
            (
                "l5",
                "Chennai Immunization Center",
                "Clinic",
                "Vaccines",
                "RotaGuard-V",
                "< ₹5L/month",
                "Product Inquiry",
                "Chennai",
                "admin@cic-chennai.example.in",
                "9444556677",
                55,
                "r5",
                "Pending",
                "Pending Approval",
                "Niche immunization clinic. Low immediate potential; consent verification pending.",
                "2026-11-30T07:30:00Z",
                "2026-12-05",
                "2026-11-30T07:30:00Z",
                0,
                json.dumps({"orgType": 10, "productInterest": 12, "businessPotential": 8, "engagement": 8, "intent": 7, "territory": 6, "history": 4}),
            ),
            (
                "l6",
                "HealthPlus Pharmacy Network",
                "Distributor",
                "Anti-Infectives",
                "BetaShield-C",
                "₹25L+/month",
                "Bulk Quotation",
                "Mumbai",
                "procurement@healthplus.example.in",
                "9820334455",
                81,
                "r2",
                "Hot Lead",
                "Pending Approval",
                "Large distributor with pan-India reach. Bulk quotation for flagship product.",
                "2026-11-30T09:00:00Z",
                "2026-12-03",
                "2026-11-30T09:00:00Z",
                1,
                json.dumps({"orgType": 16, "productInterest": 15, "businessPotential": 20, "engagement": 12, "intent": 10, "territory": 5, "history": 3}),
            ),
        ]
        with conn:
            conn.executemany(
                """
                INSERT INTO leads (
                    id, org_name, org_type, therapeutic_area, product_interest,
                    order_potential, intent, territory, email, phone, ai_score,
                    assigned_rep_id, status, approval_status, ai_reason,
                    submitted_at, follow_up_date, last_activity_at, consent,
                    score_breakdown_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                leads,
            )

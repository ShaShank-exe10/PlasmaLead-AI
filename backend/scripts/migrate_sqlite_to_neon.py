"""
Idempotent migration script: SQLite (backend/pharmalead.db) -> Neon PostgreSQL.
- Preserves all IDs and foreign-key relationships.
- Prevents duplicates on repeated runs via ON CONFLICT DO NOTHING.
- Verifies source vs target row counts and foreign-key integrity.
- Never prints database credentials.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import get_settings
from app.db import _init_postgres_schema, get_connection, get_postgres_connection


def main() -> None:
    settings = get_settings()
    if not (settings.database_url_unpooled or settings.database_url):
        raise RuntimeError("DATABASE_URL / DATABASE_URL_UNPOOLED not configured in backend/.env")

    backend_dir = Path(__file__).resolve().parent.parent
    candidates = [
        backend_dir / settings.database_path,
        backend_dir.parent / settings.database_path,
        backend_dir / "pharmalead.db",
    ]
    sqlite_path = next((p for p in candidates if p.exists()), None)
    if sqlite_path is None:
        raise FileNotFoundError(f"SQLite source database not found in: {candidates}")
    print("Migrating from SQLite source:", sqlite_path.name)

    pg_dsn = settings.database_url_unpooled or settings.database_url
    _init_postgres_schema(pg_dsn)

    src = get_connection(str(sqlite_path))
    dst = get_postgres_connection(pg_dsn)

    try:
        reps = src.execute("SELECT id, name, territory, specialty_json, active_leads, avatar FROM sales_reps").fetchall()
        leads = src.execute(
            """
            SELECT id, org_name, org_type, therapeutic_area, product_interest,
                   order_potential, intent, territory, email, phone, ai_score,
                   assigned_rep_id, status, approval_status, ai_reason,
                   submitted_at, follow_up_date, last_activity_at, consent,
                   score_breakdown_json, lead_source, assignment_reasoning, notes
            FROM leads
            """
        ).fetchall()
        notifications = src.execute(
            "SELECT id, rep_id, lead_id, event_type, message, is_read, created_at FROM notifications"
        ).fetchall()
        interactions = src.execute(
            "SELECT id, lead_id, rep_id, channel, notes, created_at FROM interactions"
        ).fetchall()
        audit_logs = src.execute(
            "SELECT id, entity_type, entity_id, action, details, created_at FROM audit_logs"
        ).fetchall()
        import_batches = src.execute(
            "SELECT id, filename, lead_source, total_rows, imported_count, skipped_duplicates, error_count, created_at FROM import_batches"
        ).fetchall()

        with dst:
            for r in reps:
                dst.execute(
                    """
                    INSERT INTO sales_reps (id, name, territory, specialty_json, active_leads, avatar)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (r["id"], r["name"], r["territory"], r["specialty_json"], r["active_leads"], r["avatar"]),
                )
            for l in leads:
                dst.execute(
                    """
                    INSERT INTO leads (
                        id, org_name, org_type, therapeutic_area, product_interest,
                        order_potential, intent, territory, email, phone, ai_score,
                        assigned_rep_id, status, approval_status, ai_reason,
                        submitted_at, follow_up_date, last_activity_at, consent,
                        score_breakdown_json, lead_source, assignment_reasoning, notes
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (
                        l["id"], l["org_name"], l["org_type"], l["therapeutic_area"], l["product_interest"],
                        l["order_potential"], l["intent"], l["territory"], l["email"], l["phone"], l["ai_score"],
                        l["assigned_rep_id"], l["status"], l["approval_status"], l["ai_reason"],
                        l["submitted_at"], l["follow_up_date"], l["last_activity_at"], l["consent"],
                        l["score_breakdown_json"], l["lead_source"], l["assignment_reasoning"], l["notes"],
                    ),
                )
            for n in notifications:
                dst.execute(
                    """
                    INSERT INTO notifications (id, rep_id, lead_id, event_type, message, is_read, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT DO NOTHING
                    """,
                    (n["id"], n["rep_id"], n["lead_id"], n["event_type"], n["message"], n["is_read"], n["created_at"]),
                )
            for i in interactions:
                dst.execute(
                    """
                    INSERT INTO interactions (id, lead_id, rep_id, channel, notes, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (i["id"], i["lead_id"], i["rep_id"], i["channel"], i["notes"], i["created_at"]),
                )
            for a in audit_logs:
                dst.execute(
                    """
                    INSERT INTO audit_logs (id, entity_type, entity_id, action, details, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (a["id"], a["entity_type"], a["entity_id"], a["action"], a["details"], a["created_at"]),
                )
            for b in import_batches:
                dst.execute(
                    """
                    INSERT INTO import_batches (
                        id, filename, lead_source, total_rows, imported_count, skipped_duplicates, error_count, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (
                        b["id"], b["filename"], b["lead_source"], b["total_rows"],
                        b["imported_count"], b["skipped_duplicates"], b["error_count"], b["created_at"],
                    ),
                )

        tables = ["sales_reps", "leads", "notifications", "interactions", "audit_logs", "import_batches"]
        src_counts = {t: src.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in tables}
        dst_counts = {t: dst.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in tables}

        orphan_leads = dst.execute(
            "SELECT COUNT(*) FROM leads WHERE assigned_rep_id IS NOT NULL AND assigned_rep_id NOT IN (SELECT id FROM sales_reps)"
        ).fetchone()[0]

        print("SQLite source counts:", src_counts)
        print("Neon target counts:  ", dst_counts)
        print("Orphaned lead FKs:   ", orphan_leads)
    finally:
        src.close()
        dst.close()


if __name__ == "__main__":
    main()

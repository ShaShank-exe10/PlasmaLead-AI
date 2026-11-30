# PharmaLead AI — Architecture & Design

## 1. System Overview

PharmaLead AI separates **deterministic business/compliance logic** from **optional generative AI assistance**:

- **Frontend (`frontend/`):** React 19 + Vite + Tailwind CSS v4 SPA with two modes:
  1. **Public Company Portal** (Aetheris Biopharma): Hero section, therapeutic catalog, AI Smart Paste lead extraction draft review, and B2B lead capture form with mandatory consent.
  2. **Executive CRM & AI Dashboard**: KPI cards, in-app rep assignment alerts, sortable/filterable priority lead queue, overdue/stalled opportunity indicators, AI Copilot slide-over drawer, and Recharts analytics.
- **Backend (`backend/`):** FastAPI + SQLite (`pharmalead.db`), implementing scoring, duplicate detection, territory/specialty rep assignment, idempotent notifications, policy gates, audit logging, and server-side `google-genai` integration.

## 2. SQLite Database Schema (`backend/app/db.py`)

- `sales_reps`: `id`, `name`, `territory`, `specialty_json`, `active_leads`, `avatar`
- `leads`: `id`, `org_name`, `org_type`, `therapeutic_area`, `product_interest`, `order_potential`, `intent`, `territory`, `email`, `phone`, `ai_score`, `assigned_rep_id`, `status`, `approval_status`, `ai_reason`, `submitted_at`, `follow_up_date`, `last_activity_at`, `consent`, `score_breakdown_json`
- `notifications`: `id`, `rep_id`, `lead_id`, `event_type`, `message`, `is_read`, `created_at` with `UNIQUE(lead_id, rep_id, event_type)` for idempotent alert creation
- `interactions`: `id`, `lead_id`, `rep_id`, `channel`, `notes`, `created_at`
- `audit_logs`: `id`, `entity_type`, `entity_id`, `action`, `details`, `created_at`

## 3. AI Inputs, Outputs & Policy Boundaries (`backend/app/ai_service.py`, `domain.py`)

- **Default Offline Mode (`AI_PROVIDER=offline`):** Heuristic extractor and deterministic brief generator run locally with zero external calls.
- **Optional Gemini Mode (`AI_PROVIDER=gemini`):** Uses `google-genai` SDK with `GEMINI_MODEL` (default `gemini-2.5-flash`), `GEMINI_TIMEOUT_SECONDS` (default `15`), bounded input (`MAX_INPUT_CHARS = 4000`), and Pydantic schema validation.
- **Untrusted Data & Safety Boundaries:**
  - Gemini **never** decides consent, modifies scores, assigns reps, writes to SQLite, or sends messages.
  - Private contact fields (`email`, `phone`) and credentials are excluded from Gemini prompts.
  - Outreach policy (`evaluate_outreach_policy`) runs deterministically in Python: if `consent` is missing or `approval_status != 'Approved'`, external outreach and email drafts are blocked and `POST /api/leads/{id}/interactions` returns `403`.

## 4. Human Approvals & Notifications

- New leads are created with `approval_status = 'Pending Approval'`.
- `POST /api/leads/{id}/approve` updates the lead and inserts one notification into `notifications` (`INSERT OR IGNORE` on `UNIQUE(lead_id, rep_id, event_type)`) inside a **single SQLite transaction**. Retrying approval is idempotent and never creates duplicate alerts.

## 5. Configuration & API Endpoints

- `GET /api/health` — Public runtime status (`aiProvider`, `geminiConfigured`, `geminiModel`; never exposes `GEMINI_API_KEY`)
- `GET /api/reps` — List territory sales reps
- `GET /api/leads` — Priority-sorted leads with `isDue`, `isOverdue`, `stalledReason`
- `POST /api/leads` — Validate consent, check duplicates (`409`), score, assign rep, save lead
- `POST /api/leads/{id}/approve` — Approve assignment + create idempotent rep notification
- `PATCH /api/leads/{id}` — Update lead status, consent, or follow-up date
- `GET /api/notifications` & `POST /api/notifications/{id}/read` — In-app rep alerts
- `POST /api/ai/extract` — Extract reviewable draft from pasted inquiry text
- `POST /api/leads/{id}/brief` — Generate policy-gated lead brief & next best action
- `POST /api/leads/{id}/interactions` — Revalidate current DB policy state and record approved outreach
- `GET /api/analytics` — KPIs, territory breakdown, and rep workload

## 6. Attribution & Team Contributions

- **Dependencies:** FastAPI, Uvicorn, Pydantic, `google-genai`, Python `sqlite3`, React, Vite, Tailwind CSS, Motion, Lenis, Recharts, Phosphor Icons.
- **Synthetic Data:** All sample organizations, products, and rep profiles are fictional B2B datasets created for the JNNCE PharmaLead AI hackathon.
- **Team Contributions:**
  - **Shreyas / ShaShank-exe10:** Product architecture, Aetheris Biopharma portal UI, executive CRM dashboard, backend APIs, AI policy gates, and verification.

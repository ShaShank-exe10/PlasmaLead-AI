# PharmaLead AI — Architecture & Design

## 1. System Overview

PharmaLead AI separates **deterministic business, scoring, and compliance logic** from **generative AI assistance**:

- **Frontend (`frontend/`):** React 19 + Vite + Tailwind CSS v4 SPA with three navigation modes:
  1. **Public Company Portal:** Aetheris Biopharma hero, product catalog, AI Smart Paste lead extraction, multichannel `Lead Source` selector, and B2B lead capture form.
  2. **About & Vision:** Corporate mission, milestones timeline, interactive `@svg-maps/india` HeatSense expansion map, and Vision 2030.
  3. **Executive CRM & AI Dashboard (Auth-Gated):** Executive login screen, KPI cards, rep/stalled notifications, sortable/filterable priority lead queue (`Conversion (Est.)`, `Lead Source`, `Risk Level`, `Import Leads` CSV modal), AI Copilot drawer, and Recharts/distribution analytics.
- **Backend (`backend/`):** FastAPI + SQLite (`pharmalead.db`) implementing HMAC-SHA256 executive authentication, deterministic qualification scoring, bounded heuristic conversion estimation, explainable rep matching, CSV bulk import, idempotent notifications, policy gates, audit logging, and OpenRouter/Ollama/Gemini/OpenAI/Offline AI services.

---

## 2. SQLite Database Schema (`backend/app/db.py`)

- **`sales_reps`**: `id`, `name`, `territory`, `specialty_json`, `active_leads`, `avatar`
- **`leads`**: `id`, `org_name`, `org_type`, `therapeutic_area`, `product_interest`, `order_potential`, `intent`, `territory`, `email`, `phone`, `ai_score`, `assigned_rep_id`, `status`, `approval_status`, `ai_reason`, `submitted_at`, `follow_up_date`, `last_activity_at`, `consent`, `score_breakdown_json`, plus additive migration columns `lead_source`, `assignment_reasoning`, `notes`
- **`notifications`**: `id`, `rep_id`, `lead_id`, `event_type`, `message`, `is_read`, `created_at` with `UNIQUE(lead_id, rep_id, event_type)` for idempotent `ASSIGNMENT_APPROVED` and `STALLED_OPPORTUNITY` alerts
- **`interactions`**: `id`, `lead_id`, `rep_id`, `channel`, `notes`, `created_at`
- **`audit_logs`**: `id`, `entity_type`, `entity_id`, `action`, `details`, `created_at`
- **`import_batches`**: `id`, `filename`, `lead_source`, `total_rows`, `imported_count`, `skipped_duplicates`, `error_count`, `created_at`

---

## 3. AI Routing, Optimization & Policy Boundaries (`backend/app/ai_service.py`, `domain.py`)

- **Primary Provider (`AI_PROVIDER=openrouter`):** Calls `https://openrouter.ai/api/v1/chat/completions` using `openrouter/free` (free-only guard refuses switching to paid models).
- **3-Tier Automatic Fallback:** `OpenRouter Free → Ollama (local) → Deterministic Offline Engine`.
- **Free-Tier Optimization:**
  - In-memory TTL caches (`_EXTRACTION_CACHE`, `_BRIEF_CACHE`, 10-min TTL, max 128 entries).
  - Async in-flight deduplication (`_BRIEF_INFLIGHT_LOCKS`) and request throttling (`0.8s` min interval).
  - `HTTP 429` cooldown (`30s`) with zero excessive retries.
  - Zero AI calls on dashboard load, filtering, scoring, conversion estimation, rep matching, or CSV bulk import.
- **Compliance & Untrusted Data Boundaries:**
  - External LLMs **never** compute scores, assign reps, write to SQLite, or bypass consent/approval gates.
  - `evaluate_outreach_policy` runs deterministically in Python: when `consent` is missing or `approval_status != 'Approved'`, `contactAllowed=False`, `emailDraft=None`, `recommendedChannel="Internal Review Only"`, and `POST /api/leads/{id}/interactions` returns `403`.

---

## 4. Security & Authentication (`backend/app/main.py`, `config.py`)

- `POST /api/auth/login` validates `EXECUTIVE_EMAIL` and `EXECUTIVE_PASSWORD` via `hmac.compare_digest` and issues an HMAC-SHA256 signed Bearer token (`12h` TTL).
- `require_executive` enforces Bearer token verification on all confidential CRM endpoints (`/api/leads` GET, `/api/reps`, `/api/leads/{id}/approve`, `/api/leads/{id}/recommendation`, `/api/leads/{id}/reassign`, `/api/leads/import-csv`, `/api/leads/{id}/brief`, `/api/leads/{id}/interactions`, `/api/notifications*`, `/api/analytics`).
- `POST /api/auth/demo-login` is controlled server-side via `ENABLE_DEMO_LOGIN` (set `false` in production).
- `CORS_ORIGINS` is configurable via environment variables.

---

## 5. Attribution & Team Contributions

- **Dependencies:** FastAPI, Uvicorn, Pydantic, `httpx`, `google-genai`, Python `sqlite3`, React 19, Vite 8, Tailwind CSS v4, Motion, Lenis, Recharts, `@svg-maps/india`, Phosphor Icons.
- **Synthetic Data:** All sample organizations, products, rep profiles, and `[SYNTHETIC DEMO]` records are fictional B2B datasets created for the JNNCE PharmaLead AI hackathon.

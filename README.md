# PharmaLead AI — Aetheris Biopharma

An explainable, compliance-aware B2B pharmaceutical lead qualification, conversion estimation, intelligent territory assignment, and opportunity acceleration platform.

> **Synthetic Data Notice:** All pre-seeded organizations, contacts, sales representatives, regional expansion metrics, and `[SYNTHETIC DEMO]` records are **fictional B2B demonstration data** created for the JNNCE PharmaLead AI hackathon. No real patient or personal data is used.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Lenis, Recharts, `@svg-maps/india`, Phosphor Icons
- **Backend:** Python 3.12, FastAPI, Uvicorn, **Neon PostgreSQL (`psycopg` v3)** primary with selectable **SQLite (`sqlite3`)** local backup, Pydantic v2, `httpx`, `google-genai`
- **AI Integration:** OpenRouter Free (`openrouter/free`) primary with TTL caching, throttling, and automatic 3-tier fallback (`OpenRouter Free → Ollama → Deterministic Offline Engine`). Also supports `openai` and `gemini`.Antigravity was used during development.

---

## Core Capabilities

1. **Public Company Portal (`/` — Portal Mode):** Aetheris Biopharma therapeutic catalog, AI Smart Paste lead extraction, multichannel `Lead Source` capture, duplicate detection (`409`), and mandatory compliance consent.
2. **About & Vision (`/` — About Mode):** Corporate mission, milestones timeline, interactive state-level **Pan-India HeatSense Expansion Map** (`@svg-maps/india`), and Vision 2030.
3. **Executive-Only CRM & AI Dashboard (`/` — Dashboard Mode):**
   - **Executive Authentication:** HMAC-SHA256 signed Bearer token (`POST /api/auth/login`), configurable `EXECUTIVE_EMAIL` / `EXECUTIVE_PASSWORD`, and optional dev `Quick Demo Login`.
   - **Explainable Lead Qualification (`0–100`):** Deterministic multi-factor scoring with per-factor breakdowns and explanations.
   - **Conversion Likelihood Engine (`5%–95%`):** Separate bounded heuristic (`Bounded Heuristic Estimate (Non-Statistical)`) with risk level (`Low`, `Medium`, `High`, `Critical`), positive/negative factors, and suggested improvements.
   - **Intelligent Rep Assignment & Reassignment:** Territory, specialty, portfolio, workload, and prior-history matching with match score, reasoning, alternatives, and executive reassignment.
   - **Multichannel CSV Bulk Import:** Downloadable template, validation, preview, duplicate skipping, row-level errors, and deterministic scoring (zero AI quota consumed).
   - **AI Copilot & Next-Best-Action:** Structured recommendations (action, priority, channel, follow-up date, compliance restrictions) with OpenRouter natural-language summaries/drafts and deterministic policy gates.
   - **Stalled Opportunity Recovery & Analytics:** Overdue/inactivity/approval-delay detection, idempotent `STALLED_OPPORTUNITY` notifications, and source/risk/conversion analytics.

---

## Quick Start (Local Demo)

### 1. Environment Configuration
Copy `.env.example` to `backend/.env` (never commit `.env` files):

```env
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=your_openrouter_key_here
OPENROUTER_MODEL=openrouter/free
OPENROUTER_TIMEOUT_SECONDS=30
DATABASE_PATH=backend/pharmalead.db
STALLED_DAYS_THRESHOLD=7
EXECUTIVE_EMAIL=executive@aetherisbiopharma.com
EXECUTIVE_PASSWORD=change-me-in-production
AUTH_SECRET=change-me-to-32-plus-random-chars
ENABLE_DEMO_LOGIN=true
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 2. Backend Setup (FastAPI + SQLite)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

*(Optional)* Seed the non-destructive synthetic demo dataset (adds 7 `[SYNTHETIC DEMO]` scenarios including stalled, overdue, converted, and pending-consent leads without overwriting existing records):
```powershell
.\.venv\Scripts\python.exe scripts/seed_synthetic_demo.py
```

### 3. Frontend Setup (React + Vite)
```powershell
cd frontend
npm install
npm run dev -- --port 5173
```
Open [http://localhost:5173](http://localhost:5173).

---

## API Summary

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/health` | Public | Safe runtime provider status & AI usage/cache counters |
| `POST /api/auth/login` | Public | Verify executive credentials & issue HMAC Bearer token |
| `POST /api/auth/demo-login` | Public (if `ENABLE_DEMO_LOGIN=true`) | One-click demo executive token |
| `POST /api/leads` | Public | Submit B2B inquiry with consent & duplicate check (`409`) |
| `POST /api/ai/extract` | Public | Extract structured lead draft from unstructured text |
| `GET /api/leads/import-template` | Public | Download sample CSV import template |
| `GET /api/leads` | Executive Bearer | List leads with conversion estimate, risk & stalled flags |
| `POST /api/leads/import-csv` | Executive Bearer | Validate, preview, and bulk-import CSV leads |
| `POST /api/leads/{id}/approve` | Executive Bearer | Approve assignment + idempotent rep notification |
| `GET /api/leads/{id}/recommendation` | Executive Bearer | Deterministic rep match score & alternatives |
| `POST /api/leads/{id}/reassign` | Executive Bearer | Reassign lead to another rep with audit log |
| `POST /api/leads/{id}/brief` | Executive Bearer | Policy-gated AI Copilot brief & structured Next-Best-Action |
| `POST /api/leads/{id}/interactions` | Executive Bearer | Revalidate policy & log approved outreach |
| `GET /api/notifications`, `POST .../read` | Executive Bearer | Rep assignment & stalled opportunity alerts |
| `GET /api/analytics` | Executive Bearer | KPIs, territory, funnel, workload, source & risk distributions |

---

## Deployment Preparation

### Frontend (Vercel)
- Configuration provided in [frontend/vercel.json](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/vercel.json) (SPA rewrite + security headers).
- Set `VITE_API_URL=https://<your-backend-domain>/api` in Vercel project environment variables.
- Build command: `npm run build`, Output directory: `dist`.

### Backend (Render / Cloud FastAPI + Neon PostgreSQL)
- Configuration provided in [render.yaml](file:///C:/Users/shrey/Desktop/PharmaLead-AI/render.yaml) and [backend/Procfile](file:///C:/Users/shrey/Desktop/PharmaLead-AI/backend/Procfile).
- **Permanent Cloud Database (Neon PostgreSQL):** Configure `DB_PROVIDER=postgresql`, `DATABASE_URL` (pooled), and `DATABASE_URL_UNPOOLED` (for schema initialization/migrations) in Render environment variables — no paid persistent disk required.
- **SQLite Backup:** Retain `DB_PROVIDER=sqlite` + `DATABASE_PATH` for local offline backups, or run `backend/scripts/migrate_sqlite_to_neon.py` to idempotently migrate local SQLite records to Neon.
- **Production Security Checklist:** Set `ENABLE_DEMO_LOGIN=false`, strong `EXECUTIVE_PASSWORD`, persistent 32+ char `AUTH_SECRET`, and `CORS_ORIGINS=https://<your-vercel-domain>`.

---

## Hackathon Requirement Coverage

- **Explainable Lead Scoring:** Deterministic 7-parameter score + per-factor explanations.
- **Conversion Likelihood & Risk:** Separate bounded heuristic with positive/negative drivers.
- **Intelligent Territory Assignment:** Multi-factor rep matching + human approval & reassignment.
- **Multichannel Capture:** Web form, AI text extraction, lead source tracking, and CSV bulk import.
- **Stalled Opportunity Recovery & Next-Best-Action:** Automated detection, idempotent alerts, and structured Copilot actions.
- **Compliance & Security:** Mandatory consent, manager approval gates, HMAC Bearer auth, and audit logging.
- **Resilient Free AI:** OpenRouter `openrouter/free` with caching, throttling, and `Ollama → Offline` fallback.

---

## Testing

```powershell
# Backend (16 automated tests)
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend production build & lint
cd frontend
npx vite build
npm run lint
```

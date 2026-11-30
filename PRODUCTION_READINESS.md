# PharmaLead AI — Production Readiness & Security Audit Report

**Audit Date:** 2026-12-01  
**Auditor Scope:** Full-stack QA, cybersecurity, compliance-gate, responsiveness, and deployment readiness audit of `PharmaLead-AI` (`frontend/` + `backend/`).  
**Constraint Compliance:** No redesign, no theme changes, no deletion of existing database records.

---

## 1. Implemented Features

### Frontend (`frontend/src/`)
- **Public Company Portal (`mode === 'portal'`)**:
  - Sticky mode-switching header ([Navbar.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/Navbar.jsx)) with responsive labels (`Portal`, `About`, `Dashboard` on mobile; full titles on `sm+`).
  - Parallax hero with animated counters ([HeroSection.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/HeroSection.jsx)).
  - Searchable & filterable pharmaceutical product catalog across 5 therapeutic areas (`Oncology`, `Cardiology`, `Diagnostics`, `Anti-Infectives`, `Vaccines`) with "Request Quote" pre-fill ([ProductCatalog.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/ProductCatalog.jsx)).
  - B2B Lead Capture Form with AI Draft Extraction (`POST /api/ai/extract`), duplicate-organization detection (`409 Conflict` handling), and mandatory compliance consent checkbox ([LeadForm.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/LeadForm.jsx)).
- **About & Vision (`mode === 'about'`)**:
  - Dedicated hero (`/images/about-hero.jpg`), Mission & Core Values cards, Impact Stats, Key Milestones timeline with themed photo backdrop, authentic state-level India HeatSense expansion map using `@svg-maps/india` ([IndiaExpansionHeatmap.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/IndiaExpansionHeatmap.jsx)), Vision 2030 pillars, and Partner CTA banner ([AboutVision.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/AboutVision.jsx)).
- **Executive Authentication & CRM Dashboard (`mode === 'dashboard'`)**:
  - Role-gated **Executive CRM Login** ([ExecutiveLogin.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/ExecutiveLogin.jsx)) with email/password sign-in, **Quick Demo Login (Executive)**, `sessionStorage` persistence, and **Sign Out** button.
  - KPI summary cards ([KPICards.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/KPICards.jsx)), Rep Assignment Notifications panel, sortable/filterable Priority Lead Queue ([LeadQueueTable.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/LeadQueueTable.jsx)), AI Copilot Drawer with Explainable AI score breakdown & compliance policy gate ([AICopilotDrawer.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/AICopilotDrawer.jsx)), and live-data Analytics charts ([AnalyticsSection.jsx](file:///C:/Users/shrey/Desktop/PharmaLead-AI/frontend/src/components/AnalyticsSection.jsx)).

### Backend (`backend/app/`)
- FastAPI REST API ([main.py](file:///C:/Users/shrey/Desktop/PharmaLead-AI/backend/app/main.py)) backed by SQLite ([db.py](file:///C:/Users/shrey/Desktop/PharmaLead-AI/backend/app/db.py)) with 5 tables: `sales_reps`, `leads`, `notifications`, `interactions`, `audit_logs`.
- Deterministic AI lead scoring, territory/specialty rep assignment, overdue/stalled detection, and compliance outreach policy gate ([domain.py](file:///C:/Users/shrey/Desktop/PharmaLead-AI/backend/app/domain.py)).
- Multi-provider AI service supporting `openai`, `gemini`, `ollama`, and deterministic `offline` fallback ([ai_service.py](file:///C:/Users/shrey/Desktop/PharmaLead-AI/backend/app/ai_service.py)).
- HMAC-SHA256 signed Bearer token executive authentication (`POST /api/auth/login`, `POST /api/auth/demo-login`, `require_executive` dependency).

---

## 2. Verified Working Features

- **Backend Automated Test Suite (`pytest`)**: All **10/10** tests pass (`3.19s`) covering health/no-secret-leak, offline extraction, mocked Gemini extraction + fallbacks, duplicate detection & creation, idempotent approval notifications, consent-missing outreach blocking (`403`), overdue/stalled detection, mocked Ollama brief + policy enforcement, and executive authentication/authorization (`401`/`403`).
- **Executive Auth & Backend Authorization**:
  - Unauthenticated requests to `/api/leads`, `/api/reps`, `/api/notifications`, `/api/analytics`, `/api/leads/{id}/approve`, and `/api/leads/{id}/brief` return `401 Unauthorized`.
  - Valid executive login issues an HMAC-SHA256 signed Bearer token (12h TTL); `ENABLE_DEMO_LOGIN=false` disables `/api/auth/demo-login` (`403`).
- **SQLite Persistence**: Verified existing database (`backend/pharmalead.db`) retains live seeded + created records (`sales_reps: 5`, `leads: 11`, `interactions: 4`, `audit_logs: 9`).
- **Desktop E2E (`1280x800`)**:
  - Public Portal AI extraction populated form fields via live backend (`POST /api/ai/extract`) with graceful offline fallback when OpenAI returned `HTTP 429`.
  - About & Vision rendered all sections, including interactive state selection on `@svg-maps/india`.
  - Quick Demo Login connected to `SQLite Live · 11 leads`, rendered all KPI cards, Priority Lead Queue, Copilot Drawer (`Assigned Territory Rep (Pending Approval)`, score breakdown, policy gate, lead brief), and Analytics charts, and `Sign Out` returned to login.
- **Mobile Responsiveness (`390x844`)**:
  - Verified `html`/`body` width `375px` (`<= 390px` viewport), `0` horizontal overflow across Portal, About & Vision, and Dashboard, and all 3 navbar tabs (`Portal`, `About`, `Dashboard`) visible without clipping (`right = 359.00px <= 375px`).

---

## 3. Incomplete Features

- **Live Gemini Connectivity**: `GEMINI_API_KEY` is not configured (`geminiConfigured: False` in `/api/health`). Only mocked Gemini tests were executed; live Google Gemini API calls remain unverified.
- **Live OpenAI Generation**: `OPENAI_API_KEY` is configured (`openaiConfigured: True`), and live requests were attempted against `gpt-4o-mini`, but the OpenAI account returned **`HTTP 429`** (rate limit / quota exhausted), so live LLM output could not be verified end-to-end.
- **Live Ollama Connectivity**: Ollama is not installed/running on `127.0.0.1:11434`; only mocked Ollama tests were verified.
- **Backend `/api/analytics` Utilization**: `AnalyticsSection.jsx` now computes Territory Performance, Conversion Funnel, and Rep Workload from the `leads` array in React state rather than fetching `/api/analytics` (which remains available for API consumers).

---

## 4. Test Results

| Check | Scope | Result | Notes |
|---|---|---|---|
| `pytest -v` (`backend/`) | 10 unit/API integration tests | **10 passed in 3.19s** | Includes new `test_executive_auth_and_authorization`; Gemini/Ollama tests use mocks |
| `npx vite build` (`frontend/`) | Production bundle compilation | **Passed (`1.78s`)** | Output: `1,216.16 kB` JS (`372.29 kB` gzip), `56.09 kB` CSS (`9.41 kB` gzip); 1 chunk-size warning (`> 500 kB`) |
| `npm run lint` (`frontend/`) | `oxlint` static analysis (17 files) | **0 errors, 12 warnings** | Warnings are React Compiler / hook lint hints (`set-state-in-effect`, `static-components`, `preserve-manual-memoization`) |
| Live OpenAI API Probe | `extract_lead_from_text` & `generate_lead_brief` | **HTTP 429 -> Offline Fallback** | Graceful fallback verified; live OpenAI completion blocked by quota/429 |
| Live Gemini API Probe | `/api/health` (`geminiConfigured`) | **Not Configured** | No `GEMINI_API_KEY` in `.env` |
| Browser E2E (Desktop `1280x800`) | Portal, About & Vision, Login, Dashboard, Copilot | **Passed** | `0` console errors; `SQLite Live · 11 leads`; `Cell` missing-import bug found & fixed before re-test |
| Browser Mobile (`390x844`) | Portal, About & Vision, Dashboard | **Passed** | Initial navbar overflow (`405.77px`) fixed; re-verified at `359.00px <= 375px` |

---

## 5. Security Findings

### Fixed During Audit
1. **[CRITICAL — FIXED] Unauthenticated Backend Executive/CRM Endpoints**:
   - *Finding:* `GET /api/leads`, `GET /api/reps`, `POST /api/leads/{id}/approve`, `PATCH /api/leads/{id}`, `GET /api/notifications`, `POST /api/notifications/{id}/read`, `POST /api/leads/{id}/brief`, `POST /api/leads/{id}/interactions`, and `GET /api/analytics` previously had no backend authentication, exposing customer PII and approval workflows to any unauthenticated HTTP client.
   - *Fix:* Implemented HMAC-SHA256 signed Bearer tokens in `POST /api/auth/login` and enforced `Depends(require_executive)` on all CRM/executive routes while keeping `GET /api/health`, `POST /api/leads`, `POST /api/ai/extract`, and `POST /api/auth/*` public.
2. **[HIGH — FIXED] Hardcoded Executive Password in Frontend JS Bundle**:
   - *Finding:* `ExecutiveLogin.jsx` previously contained `FALLBACK_EXEC_PASSWORD = ... || 'Aetheris@2026'`, exposing the executive password in compiled client JavaScript.
   - *Fix:* Removed the password string from frontend code and routed Quick Demo Login through `POST /api/auth/demo-login` (controlled server-side via `ENABLE_DEMO_LOGIN`).
3. **[MEDIUM — FIXED] Hardcoded Localhost CORS Origins**:
   - *Finding:* `CORSMiddleware` previously hardcoded `http://localhost:5173` and `http://127.0.0.1:5173`.
   - *Fix:* Added `CORS_ORIGINS` environment configuration in `backend/app/config.py`.

### Remaining Findings
4. **[HIGH — OPEN] Default Executive Password & Demo Login Enabled by Default**:
   - `backend/app/config.py` defaults `EXECUTIVE_PASSWORD` to `"Aetheris@2026"` and `ENABLE_DEMO_LOGIN` to `"true"` when env vars are unset. In any internet-facing deployment, both MUST be explicitly overridden (`ENABLE_DEMO_LOGIN=false`, strong `EXECUTIVE_PASSWORD`, and persistent `AUTH_SECRET`).
5. **[MEDIUM — OPEN] No Rate Limiting on Public Endpoints**:
   - `POST /api/auth/login`, `POST /api/leads`, and `POST /api/ai/extract` lack rate limiting (brute-force login / spam / AI quota exhaustion risk).
6. **[MEDIUM — OPEN] Ephemeral `AUTH_SECRET` Default for Multi-Worker Deployments**:
   - When `AUTH_SECRET` is unset, `config.py` generates a per-process random secret (`_EPHEMERAL_AUTH_SECRET`), which invalidates tokens on server restart and breaks across multiple Uvicorn/Gunicorn workers.
7. **[LOW — OPEN] `sessionStorage` Bearer Token Storage**:
   - Executive tokens are stored in `sessionStorage` rather than `HttpOnly; Secure; SameSite=Strict` cookies (susceptible if an XSS vector were ever introduced).

---

## 6. Deployment Requirements

To deploy PharmaLead AI safely to a public/production environment:
1. **Backend Environment Variables**:
   - `EXECUTIVE_EMAIL` and strong `EXECUTIVE_PASSWORD` (required).
   - `AUTH_SECRET` (required, 32+ random bytes; mandatory for restarts and multi-worker setups).
   - `ENABLE_DEMO_LOGIN=false` (disable one-click demo login in production).
   - `CORS_ORIGINS=https://your-frontend-domain.com` (restrict to deployed origin).
   - `AI_PROVIDER=openai|gemini|offline` with a funded/valid API key (`OPENAI_API_KEY` or `GEMINI_API_KEY`).
   - `DATABASE_PATH=/var/data/pharmalead.db` on persistent storage (or migrate to PostgreSQL for horizontal scaling).
2. **Frontend Environment Variables**:
   - `VITE_API_URL=https://your-api-domain.com/api` at build time (currently defaults to `http://127.0.0.1:8000/api`).
3. **Process & TLS**:
   - Serve behind HTTPS reverse proxy (Nginx / Caddy / Cloud Run / Render) with security headers and request rate limiting.

---

## 7. Known Limitations

- **Single-Node SQLite**: SQLite is suitable for low-to-moderate concurrent B2B traffic on a single instance, not multi-instance horizontal scaling.
- **Frontend Bundle Size**: `vite build` produces a single `1,216.16 kB` (`372.29 kB` gzip) JS chunk due to `recharts`, `motion`, `@phosphor-icons/react`, and `@svg-maps/india` being eagerly imported.
- **Non-Exhaustive `ExtractionDraft` Schema**: `schemas.py` `ExtractionDraft.provider` allows `Literal["gemini", "openai", "offline"]` (Ollama is supported for lead briefs, not extraction).
- **Static Regional Expansion Data**: `IndiaExpansionHeatmap.jsx` displays illustrative regional expansion figures (`18,200+` partners across 22 states) scoped to the About & Vision marketing narrative, separate from live CRM lead counts.

---

## 8. Recommended Fixes (Post-Audit Backlog)

1. **[High]** Enforce startup failure (or strict warning) if `ENABLE_DEMO_LOGIN=true` or default `EXECUTIVE_PASSWORD` is used when `ENVIRONMENT=production`.
2. **[Medium]** Add `slowapi` (or reverse-proxy rate limiting) on `/api/auth/login`, `/api/ai/extract`, and `/api/leads`.
3. **[Medium]** Set `AUTH_SECRET` in `.env` / secrets manager before multi-worker deployment, and consider migrating executive tokens to `HttpOnly` cookies.
4. **[Low]** Add `React.lazy()` code-splitting for `AboutVision` and `ExecutiveLogin` / Dashboard charts to bring the main JS chunk under `500 kB`.
5. **[Low]** Resolve the remaining 12 `oxlint` React Compiler warnings (`LeadQueueTable` `Th` component extraction, `AnimatedCounter` / `IndiaExpansionHeatmap` state-in-effect cleanup).

---

## 9. Evidence-Based Production Readiness Assessment

**Verdict: READY FOR STAGING / DEMO — CONDITIONAL FOR PUBLIC PRODUCTION**

- **Why it is ready for Staging / Executive Demo:**
  - All core workflows (Public B2B Portal, AI Lead Extraction + Offline Fallback, About & Vision + India HeatSense Map, Executive Login + Quick Demo Login, SQLite CRM Persistence, Idempotent Rep Notifications, Compliance Policy Gate, and Analytics Charts) are **verified working** across desktop (`1280x800`) and mobile (`390x844`) with **0 console errors** and **10/10 passing backend tests**.
  - Critical backend authorization gaps and client-side credential exposure identified during this audit have been **fixed and re-verified**.
- **Conditions required before Public Production Launch:**
  1. Set `ENABLE_DEMO_LOGIN=false`, a strong `EXECUTIVE_PASSWORD`, a persistent `AUTH_SECRET`, and production `CORS_ORIGINS` / `VITE_API_URL`.
  2. Supply a funded `OPENAI_API_KEY` (current key returned `HTTP 429`) or valid `GEMINI_API_KEY` if live LLM responses are required instead of offline fallback.
  3. Place the API behind HTTPS with rate limiting on `/api/auth/login` and `/api/leads`.

# PharmaLead AI — Live Hackathon Demo Guide

This 5-minute walkthrough demonstrates every core intelligence, AI, and compliance capability of **PharmaLead AI** using synthetic B2B data.

---

## Pre-Demo Checklist
1. **Backend running:** `http://127.0.0.1:8000` (`AI_PROVIDER=openrouter`, `OPENROUTER_MODEL=openrouter/free`).
2. **Frontend running:** `http://localhost:5173`.
3. *(Optional)* Synthetic dataset seeded via `backend\.venv\Scripts\python.exe backend\scripts\seed_synthetic_demo.py`.
4. Sample CSV ready at `backend/sample_leads_import.csv`.

---

## Demo Flow (Step-by-Step)

### Part 1: Public Company Portal & AI Smart Paste (1.5 mins)
1. Open `http://localhost:5173` (**Public Company Portal**).
2. Scroll to **Smart B2B Lead Capture** and click **AI Smart Paste** (or paste a sample inquiry):
   > `"Narayana Health Bengaluru requesting bulk quotation for OncoPrime-X oncology supply"`
3. Click **Extract Draft** → point out the **`Source: OpenRouter Free (...)`** badge, extracted fields, and evidence quotes.
4. Click **Confirm & Fill Form**, choose a **Lead Source** (e.g., `Conference & Exhibition`), enter a synthetic email, check the compliance consent box, and click **Submit**.
5. Highlight the instant **deterministic qualification score**, **territory/specialty rep assignment**, and **SQLite persistence**.

### Part 2: About & Vision + Pan-India HeatSense Map (30 secs)
1. Switch to **About & Vision** in the top navbar.
2. Scroll to **Business Expansion Across India** and click different state hubs (`Maharashtra`, `Karnataka`, `Delhi NCR`) to show interactive regional telemetry.

### Part 3: Executive Login & CRM Intelligence Queue (1.5 mins)
1. Click **Executive CRM & AI Dashboard** in the navbar.
2. Show the role-restricted **Executive CRM Login** screen (backed by HMAC-SHA256 Bearer tokens) and click **Quick Demo Login (Executive)**.
3. On the Dashboard:
   - Point out **`AI: OpenRouter Free`** and **`SQLite Live`** badges.
   - Show the **Conversion (Est.)** column (`%` + `Low`/`Medium`/`High`/`Critical Risk`), **Lead Source** tags, and **All Risk Levels** filter.
   - Click **Filter Stalled / Overdue** to isolate at-risk/overdue accounts (`[SYNTHETIC DEMO] MaxHeart Overdue Account`).

### Part 4: Multichannel CSV Bulk Import (45 secs)
1. Click **Import Leads** in the Priority Lead Queue toolbar.
2. Upload `backend/sample_leads_import.csv` → show the **Import Preview** (`Ready: 3`, zero OpenRouter calls consumed during bulk import).
3. Click **Import Valid Leads** and show the newly imported leads in SQLite with `Pending Approval`.

### Part 5: AI Copilot, Compliance Gate & Analytics (1 min)
1. Click **Copilot** on a pending-consent lead (e.g., `[SYNTHETIC DEMO] Dr. Rao Neighborhood Practice`) → show **Outreach Blocked by Policy** (`emailDraft` disabled, `Recommended Channel: Internal Review Only`).
2. Click **Copilot** on a high-priority lead (`Apollo Hospitals Bengaluru` or `[SYNTHETIC DEMO] Fortis Oncology Wing Bengaluru`):
   - Show **Conversion Likelihood** (`Bounded Heuristic Estimate (Non-Statistical)`) with `+` / `−` factors.
   - Show **Explainable AI — Score Breakdown**.
   - Show **Assigned Territory Rep** reasoning + **Reassign** dropdown.
   - Show **Structured Next Best Action** (`OpenRouter Free` badge + actual routed free model).
3. Scroll to **Analytics & Rep Workload** to show **Lead Source Distribution** and **Opportunity Risk & Conversion Distribution**.

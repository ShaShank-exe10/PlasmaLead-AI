# PharmaLead AI — Aetheris Biopharma

AI-powered B2B lead qualification, intelligent territory assignment, policy-gated copilot briefs, and opportunity acceleration for the Life Sciences & Pharmaceutical industry.

> **Demo Note:** All pre-seeded organizations, contacts, and inquiry records are **synthetic B2B demo data** only. No real patient or personal data is used.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS v4, Motion (`motion/react`), Lenis, Recharts, Phosphor Icons
- **Backend:** Python 3.12, FastAPI, Uvicorn, SQLite (`sqlite3`), Pydantic v2
- **AI Integration:** Offline deterministic engine by default (`AI_PROVIDER=offline`), with optional server-side Google Gemini via `google-genai` SDK

---

## Quick Start

### 1. Environment Configuration (Offline Mode Default)

Copy `.env.example` to `backend/.env` (or `.env` in the repo root). **Never commit `.env` files.**

```env
AI_PROVIDER=offline
GEMINI_API_KEY=
GEMINI_MODEL=
GEMINI_TIMEOUT_SECONDS=15
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:1.5b
OLLAMA_TIMEOUT_SECONDS=15
DATABASE_PATH=backend/pharmalead.db
STALLED_DAYS_THRESHOLD=7
```

- **Offline mode** works out of the box with zero API keys or local models.
- **Optional Local AI (Ollama):** Install [Ollama](https://ollama.com/), pull the model, and set `AI_PROVIDER=ollama` in `backend/.env`:
  ```powershell
  ollama pull qwen2.5:1.5b
  ```
  Then in `backend/.env`:
  ```env
  AI_PROVIDER=ollama
  OLLAMA_BASE_URL=http://127.0.0.1:11434
  OLLAMA_MODEL=qwen2.5:1.5b
  OLLAMA_TIMEOUT_SECONDS=15
  ```
  *(If Ollama is stopped or unreachable, the backend automatically falls back to the offline brief.)*
- **Optional Gemini mode:** Set `AI_PROVIDER=gemini`, provide a server-side `GEMINI_API_KEY`, and optionally set `GEMINI_MODEL` (defaults to `gemini-2.5-flash`).

### 2. Backend Setup (FastAPI + SQLite)

#### Windows (PowerShell)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### macOS / Linux
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup (React + Vite)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)**.

---

## Running Tests

### Backend Tests (Offline + Mocked Gemini, no API key required)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Production Build Check
```bash
cd frontend
npm run build
```

---

## Troubleshooting

- **Windows `python` opens Microsoft Store:** Disable the `python.exe` App Execution Alias in Windows Settings or invoke your installed Python path directly (e.g. `%LOCALAPPDATA%\Programs\Python\Python312\python.exe`).
- **Frontend shows `Local Preview` instead of `SQLite Live`:** Ensure the FastAPI backend is running on `http://127.0.0.1:8000` (`uvicorn app.main:app --reload --port 8000`).
- **Gemini falls back to `Offline`:** Check `AI_PROVIDER=gemini`, ensure `GEMINI_API_KEY` is valid in `backend/.env`, and verify network connectivity. All malformed responses, timeouts, and quota errors safely fall back to the offline engine.

---

## Documentation

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full system architecture, SQLite schema, AI input/output boundaries, human-in-the-loop approvals, and API reference.

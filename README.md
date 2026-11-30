# PharmaLead AI - AI-Powered Lead Qualification, Intelligent Assignment and Opportunity Acceleration for the Life Sciences & Pharmaceutical Industry

PharmaLead AI is an AI-powered platform designed to streamline lead qualification, intelligent territory/rep assignment, and opportunity acceleration for life sciences and pharmaceutical commercial teams.

## Tech Stack

- **Frontend:** React, Tailwind CSS, Motion, Recharts, Phosphor Icons, Lenis
- **Backend:** Python, FastAPI
- **Database:** SQLite
- **Local AI / LLM:** Ollama

## Local Setup Instructions

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended) & npm
- [Python](https://www.python.org/) (v3.10+ recommended)
- [Ollama](https://ollama.com/) installed and running locally

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/PharmaLead-AI.git
cd PharmaLead-AI
```

### 2. Frontend Setup

```bash
npm install
npm run dev
```

### 3. Backend Setup (FastAPI + SQLite)

```bash
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```

### 4. Local LLM Setup (Ollama)

Ensure Ollama is running and pull your preferred model (e.g., `llama3`):

```bash
ollama serve
ollama pull llama3
```

### 5. Environment Configuration

Create a `.env` file in the project root (never commit this file) with your local configuration values as needed.

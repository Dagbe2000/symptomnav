# SymptomNav

**Offline-first AI-powered symptom triage for community health workers**

Built for low-connectivity, low-resource settings in Sub-Saharan Africa and South Asia.
Portfolio project aligned with the World Bank AI for Development mission.

---

## Architecture

```
symptomnav/
├── backend/          FastAPI + SQLite + Ollama/Phi-3 Mini
└── frontend/         React + Vite + Dexie (IndexedDB) + PWA
```

**Data flow:**
```
CHW voice/text input → React frontend
  → POST /api/triage → FastAPI
    → Ollama (Phi-3 Mini, local inference)
    → Structured JSON (severity / action / red_flags / explanation)
  → Displayed in color-coded triage card
  → Saved to IndexedDB (offline) + SQLite (backend)
  → Background sync when connectivity restored
```

---

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Python | 3.11+ | Backend runtime |
| Node.js | 18+ | Frontend build |
| [Ollama](https://ollama.com) | latest | Local LLM inference |

---

## Setup

### 1. Install and start Ollama

```bash
# Install Ollama (Linux)
curl -fsSL https://ollama.com/install.sh | sh

# Pull Phi-3 Mini (2.2 GB quantized)
ollama pull phi3:mini

# Start Ollama server (runs on :11434)
ollama serve
```

### 2. Backend

```bash
cd backend
chmod +x start.sh
./start.sh
# API available at http://localhost:8080
# Health check: http://localhost:8080/api/health
```

Or manually:
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# App available at http://localhost:3000
```

---

## PWA Icons

Generate `icon-192.png` and `icon-512.png` and place them in `frontend/public/`:

```bash
# Install ImageMagick if needed, then:
convert -size 192x192 xc:#1B4F8A -fill white -font DejaVu-Sans-Bold \
  -pointsize 80 -gravity center -annotate 0 "SN" frontend/public/icon-192.png

convert -size 512x512 xc:#1B4F8A -fill white -font DejaVu-Sans-Bold \
  -pointsize 200 -gravity center -annotate 0 "SN" frontend/public/icon-512.png
```

---

## Key Features

- **On-device AI inference** — Phi-3 Mini via Ollama, zero external API calls
- **Offline-first PWA** — Service worker caches app shell; works after first load
- **Voice input** — Web Speech API (Chromium/Android Chrome)
- **Structured triage output** — Severity (Low/Medium/High/Emergency), action, red flags, plain-language guidance
- **Local case log** — IndexedDB via Dexie; auto-syncs to SQLite backend when online
- **English / French toggle** — AI explanation returned in selected language
- **Mobile-first** — 320px minimum, 48px touch targets, high-contrast clinical design

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/triage` | Analyze symptoms, log case, return triage result |
| GET | `/api/cases` | List recent cases from SQLite |
| POST | `/api/sync` | Bulk sync offline cases from IndexedDB |
| GET | `/api/health` | Check API and Ollama status |

### Triage request
```json
{ "symptoms": "...", "language": "en" }
```

### Triage response
```json
{
  "severity": "High",
  "action": "emergency_referral",
  "red_flags": ["difficulty breathing", "altered consciousness"],
  "explanation": "...",
  "case_id": 42
}
```

---

## System Prompt (Medical Disclaimer)

> *"You are a medical triage assistant supporting community health workers in rural developing countries. You have no access to labs or imaging. Based only on reported symptoms, return a JSON object with these exact fields: severity (Low/Medium/High/Emergency), action (treat_locally/refer_clinic/emergency_referral), red_flags (array of strings), explanation (plain language, max 3 sentences, avoid medical jargon). Never diagnose. Always recommend professional medical evaluation for Medium severity and above."*

---

## Disclaimer

**This tool supports — not replaces — clinical judgment. Always verify with a qualified health professional.**

SymptomNav is a decision-support tool. It does not diagnose. All triage recommendations require confirmation by trained health personnel.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, Dexie 3 (IndexedDB), vite-plugin-pwa |
| Backend | FastAPI, SQLAlchemy 2 (async), aiosqlite, httpx |
| AI | Ollama, Phi-3 Mini 3.8B (quantized) |
| Database | SQLite (server), IndexedDB (client) |
| Offline | Service Worker (Workbox), Background Sync |
| Voice | Web Speech API |
| i18n | English / French (built-in translation module) |

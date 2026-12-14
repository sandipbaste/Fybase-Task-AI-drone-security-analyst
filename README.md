# FlytBase Drone Security Analyst Agent

A prototype for the FlytBase Agentic AI Engineer assignment.

## Features
- Simulated drone telemetry + text-described video frames (the assignment explicitly permits text descriptions).
- AI-assisted frame analysis using OpenAI when `OPENAI_API_KEY` is configured; deterministic fallback rules otherwise.
- Object/event logs and configurable security alerts.
- Frame-by-frame indexing in Supabase PostgreSQL, searchable by time and object.
- React + Vite + Tailwind dashboard.
- Dockerfiles and Docker Compose for local development.

## Architecture
React dashboard -> FastAPI REST API -> analysis service -> Supabase PostgreSQL
                                      -> OpenAI (optional)

The prototype does not connect to a real drone or live video stream. It simulates incoming frames and telemetry.

## Requirements
- Python 3.11+
- Node.js 20+
- Supabase project
- Optional OpenAI API key

## 1. Supabase setup
1. Create a Supabase project.
2. Open **Project Settings -> Database**.
3. Copy the PostgreSQL connection string. For Render, use the Supabase **Session pooler** connection string if your Render service cannot use the direct IPv6 endpoint.
4. SQLAlchemy expects a URL beginning with `postgresql+psycopg://`. If Supabase gives `postgresql://`, replace the prefix with `postgresql+psycopg://`.
5. Tables are created automatically by the API on startup.

Do not use the Supabase `service_role` key in the browser. This project connects to Postgres from the backend only.

## 2. Run locally without Docker

### Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Set DATABASE_URL and optionally OPENAI_API_KEY in .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open http://localhost:5173. API docs: http://localhost:8000/docs.

## 3. Run with Docker Compose
At repository root:
```bash
cp backend/.env.example backend/.env
# Edit backend/.env and set DATABASE_URL
docker compose up --build
```
Frontend: http://localhost:5173
Backend docs: http://localhost:8000/docs

## 4. Demo workflow
1. Open the dashboard.
2. Click **Load demo scenario** to create sample events.
3. Review event logs and alerts.
4. Search for `truck`, `person`, or `gate`.
5. Try the **Ask analyst** box with questions such as:
   - "Show all truck events"
   - "Was anyone near the gate at midnight?"
   - "Summarize today's activity"

The demo scenario includes a person loitering near the main gate at 00:01 and a blue truck near the garage.

## 5. API endpoints
- `GET /health`
- `GET /api/dashboard`
- `POST /api/demo/run`
- `POST /api/frames/ingest`
- `GET /api/frames?query=truck&limit=50`
- `GET /api/alerts?status=open`
- `POST /api/alerts/{alert_id}/acknowledge`
- `POST /api/analyst/ask`

## 6. Deploy on Render
Create two Render services from this repository:

### Backend Web Service
- Root directory: `backend`
- Runtime: Docker
- Dockerfile path: `backend/Dockerfile` (or use the root directory setting and Dockerfile path supported by your Render setup)
- Environment variables:
  - `DATABASE_URL` = Supabase PostgreSQL connection URL (use `postgresql+psycopg://...`)
  - `OPENAI_API_KEY` = optional
  - `OPENAI_MODEL` = `gpt-4o-mini`
  - `CORS_ORIGINS` = your deployed frontend URL, e.g. `https://your-ui.onrender.com`
  - `PORT` = `8000` (Render supplies PORT; app reads it)
- Health check path: `/health`

### Frontend Static Site
- Root directory: `frontend`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment variable:
  - `VITE_API_URL` = your backend Render URL, e.g. `https://your-api.onrender.com`

If using a single Docker web service, the included `docker-compose.yml` is for local use; deploy the frontend and backend separately on Render for the simplest setup.

## Notes / limitations
- Text descriptions stand in for video frames in this prototype, as allowed in the assignment. In a production system, replace this input with a real video pipeline and a vision model.
- Loitering is approximated using the simulated event description and telemetry timestamp. A production system should track the same person across consecutive frames and calculate dwell time.
- AI output is treated as untrusted. The backend validates the response and applies explicit alert rules; do not rely on the LLM alone for emergency decisions.
- This is a prototype, not a certified safety/security system.

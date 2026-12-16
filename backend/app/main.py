
from datetime import datetime, timezone

from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, engine, get_db
from .models import Alert
from .schemas import FrameIn, FrameOut, AlertOut, AskRequest
from .services import ingest, list_frames, list_alerts, dashboard_data
from sqlalchemy.orm import Session


app = FastAPI(
    title="Drone Security Analyst API",
    version="1.0.0"
)


# CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "Drone Security Analyst API is running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db)):
    return dashboard_data(db)

@app.post("/api/frames/ingest", response_model=FrameOut)
def ingest_frame(payload: FrameIn, db: Session = Depends(get_db)):
    return ingest(db, payload)

@app.get("/api/frames", response_model=list[FrameOut])
def frames(query: str | None = None, limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    return list_frames(db, query, limit)

@app.get("/api/alerts", response_model=list[AlertOut])
def alerts(status: str | None = None, db: Session = Depends(get_db)):
    return list_alerts(db, status)

@app.post("/api/alerts/{alert_id}/acknowledge")
def acknowledge(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = "acknowledged"
    db.commit()
    return {"message": "Alert acknowledged", "id": alert_id}

@app.post("/api/demo/run")
def run_demo(db: Session = Depends(get_db)):
    samples = [
        ("demo-0001", "Blue Ford F150 truck entered the property and was spotted near the garage.", "2026-12-14T12:00:00+00:00", 18.5204, 73.8567, 35),
        ("demo-0002", "A person is standing near the main gate at midnight and appears to be loitering.", "2026-12-14T00:01:00+00:00", 18.5205, 73.8568, 32),
        ("demo-0003", "A white car passed the driveway. No unusual activity observed.", "2026-12-14T12:05:00+00:00", 18.5206, 73.8569, 36),
        ("demo-0004", "A person entered a restricted area near the rear fence.", "2026-12-14T23:40:00+00:00", 18.5207, 73.8570, 30),
        ("demo-0005", "A delivery truck stopped outside the main gate.", "2026-12-14T14:20:00+00:00", 18.5208, 73.8571, 34),
    ]
    created = 0
    for key, desc, timestamp, lat, lon, altitude in samples:
        from .schemas import Telemetry
        payload = FrameIn(
            frame_key=key,
            description=desc,
            telemetry=Telemetry(captured_at=datetime.fromisoformat(timestamp), latitude=lat, longitude=lon, altitude_m=altitude),
        )
        before = db.query(__import__("app.models", fromlist=["Frame"]).Frame).filter_by(frame_key=key).first()
        ingest(db, payload)
        if not before:
            created += 1
    return {"message": "Demo scenario processed", "new_frames": created}

@app.post("/api/analyst/ask")
def ask_analyst(payload: AskRequest, db: Session = Depends(get_db)):
    frames_found = list_frames(db, query=None, limit=200)
    q = payload.question.lower()
    matched = []
    for frame in frames_found:
        haystack = (frame.description + " " + frame.analysis + " " + " ".join(frame.objects)).lower()
        terms = [t for t in q.replace("?", "").split() if len(t) > 2 and t not in {"show", "what", "were", "was", "all", "the", "near", "today", "about"}]
        if not terms or any(term in haystack for term in terms):
            matched.append(frame)
    if "alert" in q or "loiter" in q or "midnight" in q:
        relevant_alerts = list_alerts(db)
    else:
        relevant_alerts = []
    summary = f"I found {len(matched)} matching indexed frame(s)."
    if matched:
        summary += " Latest matching activity: " + matched[0].analysis
    if relevant_alerts:
        summary += f" There are {len(relevant_alerts)} alert(s) recorded; review the alert list for details."
    return {
        "answer": summary,
        "frames": [{"id": f.id, "time": f.captured_at.isoformat(), "objects": f.objects, "description": f.description} for f in matched[:10]],
    }

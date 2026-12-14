# services.py
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from .models import Frame, Alert
from .schemas import FrameIn
from .analyzer import analyze_frame, alert_for

def ingest(db: Session, payload: FrameIn) -> Frame:
    existing = db.query(Frame).filter(Frame.frame_key == payload.frame_key).first()
    if existing:
        return existing
    analysis = analyze_frame(payload.description)
    frame = Frame(
        frame_key=payload.frame_key,
        captured_at=payload.telemetry.captured_at,
        description=payload.description,
        drone_lat=payload.telemetry.latitude,
        drone_lon=payload.telemetry.longitude,
        altitude_m=payload.telemetry.altitude_m,
        objects=analysis["objects"],
        event_type=analysis["event_type"],
        analysis=analysis["summary"],
    )
    db.add(frame)
    db.flush()
    alert_data = alert_for(payload.description, analysis["event_type"], payload.telemetry.captured_at)
    if alert_data:
        severity, title, message = alert_data
        db.add(Alert(frame_id=frame.id, severity=severity, title=title, message=message))
    db.commit()
    db.refresh(frame)
    return frame

def list_frames(db: Session, query: str | None = None, limit: int = 50):
    q = db.query(Frame)
    if query:
        term = f"%{query.lower()}%"
        q = q.filter(or_(Frame.description.ilike(term), Frame.analysis.ilike(term), Frame.event_type.ilike(term)))
    return q.order_by(desc(Frame.captured_at)).limit(min(max(limit, 1), 200)).all()

def list_alerts(db: Session, status: str | None = None):
    q = db.query(Alert)
    if status:
        q = q.filter(Alert.status == status)
    return q.order_by(desc(Alert.created_at)).limit(100).all()

def dashboard_data(db: Session):
    frames = list_frames(db, limit=100)
    alerts = list_alerts(db)
    return {
        "total_frames": db.query(Frame).count(),
        "total_alerts": db.query(Alert).count(),
        "open_alerts": db.query(Alert).filter(Alert.status == "open").count(),
        "recent_frames": frames[:10],
        "recent_alerts": alerts[:10],
    }

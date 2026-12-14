# tests/test_analyzer.py
from datetime import datetime, timezone
from app.analyzer import _fallback, alert_for

def test_truck_detected():
    result = _fallback("Blue truck spotted near the garage")
    assert "truck" in result["objects"]
    assert result["event_type"] == "vehicle"

def test_midnight_gate_alert():
    result = _fallback("Person loitering near the main gate at midnight")
    alert = alert_for("Person loitering near the main gate at midnight", result["event_type"], datetime(2026, 1, 1, 0, 1, tzinfo=timezone.utc))
    assert alert is not None
    assert alert[0] == "high"

def test_normal_frame_no_alert():
    result = _fallback("Empty driveway, no activity")
    alert = alert_for("Empty driveway, no activity", result["event_type"], datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc))
    assert alert is None

# analyzer.py
import json
import re
from openai import OpenAI
from .config import settings

SYSTEM_PROMPT = '''
You analyze a simulated drone security frame. Return only JSON with keys:
objects (array of short object names), event_type (one of person, vehicle, intrusion,
loitering, normal, unknown), summary (one sentence).
Do not infer identity, license plates, intent, or facts not present in the description.
'''

def _fallback(description: str) -> dict:
    text = description.lower()
    objects = []
    for name, pattern in [
        ("person", r"\b(person|man|woman|worker|people)\b"),
        ("truck", r"\b(truck|pickup|ford f150)\b"),
        ("car", r"\b(car|vehicle|sedan|suv)\b"),
        ("gate", r"\bgate\b"),
        ("garage", r"\bgarage\b"),
        ("bicycle", r"\b(bicycle|bike)\b"),
    ]:
        if re.search(pattern, text):
            objects.append(name)
    if "loiter" in text or ("person" in objects and ("midnight" in text or "00:" in text)):
        event = "loitering"
    elif "person" in objects and any(x in text for x in ["unauthorized", "restricted", "fence"]):
        event = "intrusion"
    elif any(x in objects for x in ["truck", "car"]):
        event = "vehicle"
    elif "person" in objects:
        event = "person"
    else:
        event = "normal"
    return {"objects": objects, "event_type": event, "summary": description.strip()}

def analyze_frame(description: str) -> dict:
    if not settings.openai_api_key:
        return _fallback(description)
    try:
        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model=settings.openai_model,
            temperature=0,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": description},
            ],
        )
        data = json.loads(response.choices[0].message.content or "{}")
        objects = data.get("objects", [])
        if not isinstance(objects, list):
            objects = []
        allowed = {"person", "vehicle", "intrusion", "loitering", "normal", "unknown"}
        event = data.get("event_type", "unknown")
        if event not in allowed:
            event = "unknown"
        return {
            "objects": [str(x)[:60] for x in objects[:20]],
            "event_type": event,
            "summary": str(data.get("summary", description))[:1000],
        }
    except Exception:
        # A provider outage should not stop event logging; use conservative local analysis.
        return _fallback(description)

def alert_for(description: str, event_type: str, captured_at) -> tuple[str, str, str] | None:
    text = description.lower()
    hour = captured_at.hour
    if event_type == "loitering" or ("person" in text and "gate" in text and (hour >= 22 or hour < 5)):
        return ("high", "Possible person loitering", f"Person activity reported near the gate at {captured_at.isoformat()}. Review the frame.")
    if event_type == "intrusion" or ("restricted area" in text and "person" in text):
        return ("critical", "Possible restricted-area entry", "A person was reported in a restricted area. Verify immediately.")
    if "smoke" in text or "fire" in text:
        return ("critical", "Possible fire or smoke", "Smoke or fire was reported in a frame. Verify immediately.")
    return None

# schemas.py
from datetime import datetime
from pydantic import BaseModel, Field

class Telemetry(BaseModel):
    captured_at: datetime
    latitude: float | None = None
    longitude: float | None = None
    altitude_m: float | None = None

class FrameIn(BaseModel):
    frame_key: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=2)
    telemetry: Telemetry

class FrameOut(BaseModel):
    id: int
    frame_key: str
    captured_at: datetime
    description: str
    drone_lat: float | None
    drone_lon: float | None
    altitude_m: float | None
    objects: list
    event_type: str
    analysis: str

    class Config:
        from_attributes = True

class AlertOut(BaseModel):
    id: int
    frame_id: int | None
    severity: str
    title: str
    message: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class AskRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)

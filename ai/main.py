"""
Sanjeevani Network — AI microservice.

Provides two ML-backed capabilities consumed by the Node gateway:
  * /predict  — 7-day resource demand forecasting (Ridge regression on lag +
                trend features, with a confidence band) and shortage-risk scoring.
  * /match    — verified-volunteer matching scored on proximity, availability,
                skill relevance and reputation.
"""
from __future__ import annotations

import math
from typing import List, Optional

import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sklearn.linear_model import Ridge

app = FastAPI(title="Sanjeevani AI", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

HORIZON = 7


class PredictRequest(BaseModel):
    resource: str
    history: List[float]


class Volunteer(BaseModel):
    id: str
    name: str
    lat: float
    lng: float
    available: bool = True
    verified: bool = True
    skills: List[str] = []
    rating: Optional[float] = 4.0
    missions: int = 0
    city: Optional[str] = None


class Alert(BaseModel):
    lat: float
    lng: float
    type: str = "SOS"


class MatchRequest(BaseModel):
    alert: Alert
    volunteers: List[Volunteer]


# Skills that matter most for a given emergency type.
SKILL_PRIORITY = {
    "Blood Shortage": {"Phlebotomy", "Driving", "First Aid"},
    "ICU Capacity": {"Nursing", "First Aid", "Oxygen Handling"},
    "Oxygen Demand": {"Oxygen Handling", "Logistics", "Driving"},
    "Accident": {"First Aid", "Driving", "Nursing"},
    "Volunteer Call": {"Logistics", "Driving"},
    "SOS": {"First Aid", "Driving"},
}


def _features(n: int) -> np.ndarray:
    """Trend + weekly-seasonality features for index 0..n-1."""
    idx = np.arange(n)
    return np.column_stack([
        idx,
        np.sin(2 * np.pi * idx / 7),
        np.cos(2 * np.pi * idx / 7),
    ])


@app.get("/health")
def health():
    return {"ok": True, "service": "sanjeevani-ai"}


@app.post("/predict")
def predict(req: PredictRequest):
    y = np.array(req.history, dtype=float)
    n = len(y)
    if n < 3:
        flat = float(y[-1]) if n else 0.0
        return {
            "resource": req.resource,
            "forecast": [round(flat)] * HORIZON,
            "lower": [round(flat)] * HORIZON,
            "upper": [round(flat)] * HORIZON,
            "slope": 0.0,
            "risk": "low",
            "confidence": 0.4,
            "source": "ai",
        }

    X = _features(n)
    model = Ridge(alpha=1.0)
    model.fit(X, y)

    residual_std = float(np.std(y - model.predict(X))) or 1.0
    future_idx = np.arange(n, n + HORIZON)
    Xf = np.column_stack([
        future_idx,
        np.sin(2 * np.pi * future_idx / 7),
        np.cos(2 * np.pi * future_idx / 7),
    ])
    preds = model.predict(Xf)
    forecast = [max(0, round(float(p))) for p in preds]
    lower = [max(0, round(float(p - 1.28 * residual_std))) for p in preds]
    upper = [max(0, round(float(p + 1.28 * residual_std))) for p in preds]

    slope = float(model.coef_[0])
    recent = float(np.mean(y[-3:]))
    nxt = forecast[0]
    if recent > 0 and nxt > recent * 1.25:
        risk = "high"
    elif recent > 0 and nxt > recent * 1.05:
        risk = "medium"
    else:
        risk = "low"

    spread = residual_std / (abs(np.mean(y)) + 1e-6)
    confidence = round(float(max(0.5, min(0.98, 1 - spread))), 2)

    return {
        "resource": req.resource,
        "forecast": forecast,
        "lower": lower,
        "upper": upper,
        "slope": round(slope, 2),
        "risk": risk,
        "confidence": confidence,
        "source": "ai",
    }


def _haversine(a_lat, a_lng, b_lat, b_lng) -> float:
    R = 6371.0
    d_lat = math.radians(b_lat - a_lat)
    d_lng = math.radians(b_lng - a_lng)
    h = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(a_lat)) * math.cos(math.radians(b_lat)) * math.sin(d_lng / 2) ** 2
    )
    return 2 * R * math.asin(math.sqrt(h))


@app.post("/match")
def match(req: MatchRequest):
    priority = SKILL_PRIORITY.get(req.alert.type, SKILL_PRIORITY["SOS"])
    scored = []
    for v in req.volunteers:
        dist = _haversine(req.alert.lat, req.alert.lng, v.lat, v.lng)
        # Proximity score decays with distance (50 km half-life).
        proximity = 100 * math.exp(-dist / 50)
        skill_overlap = len(priority & set(v.skills))
        skill_score = min(1.0, skill_overlap / max(1, len(priority))) * 100
        avail = 1.0 if v.available else 0.25
        verify = 1.0 if v.verified else 0.6
        rep = (float(v.rating or 4.0) / 5.0)
        score = (0.45 * proximity + 0.30 * skill_score + 0.25 * rep * 100) * avail * verify
        scored.append({
            "id": v.id,
            "name": v.name,
            "city": v.city,
            "skills": v.skills,
            "available": v.available,
            "verified": v.verified,
            "rating": v.rating,
            "missions": v.missions,
            "distanceKm": round(dist, 1),
            "matchScore": round(score),
        })
    scored.sort(key=lambda x: x["matchScore"], reverse=True)
    return {"matches": scored[:5], "source": "ai"}

"""
Fluxo ML Service — FastAPI
Provides smart financial analysis endpoints backed by scikit-learn.

Run:  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import numpy as np
import pandas as pd
from datetime import datetime, date
from collections import defaultdict

from features.categorizer import suggest_category
from features.anomaly import detect_anomaly
from features.forecast import forecast_spending
from features.health_score import compute_health_score
from features.clustering import cluster_spending_patterns
from features.duplicates import detect_duplicates
from features.recurring import detect_recurring
from features.goals import generate_goal_recommendations

app = FastAPI(title="Fluxo ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Shared data models ────────────────────────────────────────────────────────

class Transaction(BaseModel):
    _id: Optional[str] = None
    description: str
    amount: float
    category: Optional[str] = None
    date: str
    type: Optional[str] = None

class CategorizeRequest(BaseModel):
    description: str

class AnomalyRequest(BaseModel):
    expenses: List[Transaction]
    new_transaction: Transaction

class ForecastRequest(BaseModel):
    expenses: List[Transaction]
    monthly_budget: Optional[float] = 0

class HealthRequest(BaseModel):
    expenses: List[Transaction]
    incomes: List[Transaction]
    monthly_budget: Optional[float] = 0

class PatternsRequest(BaseModel):
    expenses: List[Transaction]

class DuplicatesRequest(BaseModel):
    expenses: List[Transaction]

class RecurringRequest(BaseModel):
    expenses: List[Transaction]

class Goal(BaseModel):
    name: str
    targetAmount: float

class GoalsRequest(BaseModel):
    expenses: List[Transaction]
    incomes: List[Transaction]
    goal: Goal

# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "Fluxo ML"}

@app.post("/categorize")
def categorize(req: CategorizeRequest):
    category = suggest_category(req.description)
    return {"category": category}

@app.post("/anomaly")
def anomaly(req: AnomalyRequest):
    result = detect_anomaly(
        [t.dict() for t in req.expenses],
        req.new_transaction.dict()
    )
    return {"data": result}

@app.post("/forecast")
def forecast(req: ForecastRequest):
    result = forecast_spending(
        [t.dict() for t in req.expenses],
        req.monthly_budget
    )
    return {"data": result}

@app.post("/health-score")
def health_score(req: HealthRequest):
    result = compute_health_score(
        [t.dict() for t in req.expenses],
        [t.dict() for t in req.incomes],
        req.monthly_budget
    )
    return {"data": result}

@app.post("/patterns")
def patterns(req: PatternsRequest):
    result = cluster_spending_patterns([t.dict() for t in req.expenses])
    return {"data": result}

@app.post("/duplicates")
def duplicates(req: DuplicatesRequest):
    result = detect_duplicates([t.dict() for t in req.expenses])
    return {"data": result}

@app.post("/recurring")
def recurring(req: RecurringRequest):
    result = detect_recurring([t.dict() for t in req.expenses])
    return {"data": result}

@app.post("/goals")
def goals(req: GoalsRequest):
    result = generate_goal_recommendations(
        [t.dict() for t in req.expenses],
        [t.dict() for t in req.incomes],
        req.goal.dict()
    )
    return {"data": result}

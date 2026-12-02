"""
AI/ML microservice for the Gym AI System.

Exposes workout and diet recommendation endpoints backed by three
swappable algorithms -- Rule-Based, Decision Tree, Random Forest --
so the Spring Boot backend (or a researcher's script) can request any
of the three and compare results. Every prediction is timed so
execution_time_ms can be logged into ai_recommendation_logs for the
research report.

Run: uvicorn app:app --reload --port 5000
Docs: http://localhost:5000/docs
"""

import time
from enum import Enum
from typing import Optional

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from recommenders.rule_based import (
    recommend_workout_split,
    recommend_diet_type,
    ACTIVITY_LEVELS,
    FITNESS_GOALS,
)
from recommenders.model_loader import load_model, load_encoders
from recommenders.plan_templates import get_workout_exercises, get_diet_meals

app = FastAPI(
    title="Gym AI Recommendation Service",
    description="Rule-Based / Decision Tree / Random Forest workout and diet recommenders",
    version="1.0.0",
)


class Algorithm(str, Enum):
    RULE_BASED = "RULE_BASED"
    DECISION_TREE = "DECISION_TREE"
    RANDOM_FOREST = "RANDOM_FOREST"


class MemberFeatures(BaseModel):
    age: int = Field(..., ge=10, le=100)
    gender: str = Field(..., description="MALE or FEMALE")
    height_cm: float = Field(..., gt=0)
    weight_kg: float = Field(..., gt=0)
    activity_level: str = Field(..., description=f"One of {ACTIVITY_LEVELS}")
    fitness_goal: str = Field(..., description=f"One of {FITNESS_GOALS}")
    algorithm: Algorithm = Algorithm.RULE_BASED
    dietary_preference: Optional[str] = "NON_VEGETARIAN"


class RecommendationResponse(BaseModel):
    algorithm: str
    label: str
    execution_time_ms: float
    plan: list


def _validate_categoricals(features: MemberFeatures):
    if features.gender.upper() not in ("MALE", "FEMALE"):
        raise HTTPException(status_code=400, detail="gender must be MALE or FEMALE")
    if features.activity_level.upper() not in ACTIVITY_LEVELS:
        raise HTTPException(status_code=400, detail=f"activity_level must be one of {ACTIVITY_LEVELS}")
    if features.fitness_goal.upper() not in FITNESS_GOALS:
        raise HTTPException(status_code=400, detail=f"fitness_goal must be one of {FITNESS_GOALS}")


def _compute_bmi(height_cm: float, weight_kg: float) -> float:
    height_m = height_cm / 100
    return round(weight_kg / (height_m ** 2), 2)


def _predict_ml(features: MemberFeatures, target: str, algorithm_key: str, bmi: float) -> str:
    model = load_model(target, algorithm_key)
    encoders = load_encoders(target)

    row = pd.DataFrame([{
        "age": features.age,
        "gender": encoders["gender"].transform([features.gender.upper()])[0],
        "height_cm": features.height_cm,
        "weight_kg": features.weight_kg,
        "bmi": bmi,
        "activity_level": encoders["activity_level"].transform([features.activity_level.upper()])[0],
        "fitness_goal": encoders["fitness_goal"].transform([features.fitness_goal.upper()])[0],
    }])

    prediction = model.predict(row)[0]
    return prediction


@app.get("/health")
def health_check():
    return {"status": "UP", "service": "gym-ai-recommendation-service"}


@app.post("/recommend/workout", response_model=RecommendationResponse)
def recommend_workout(features: MemberFeatures):
    _validate_categoricals(features)
    bmi = _compute_bmi(features.height_cm, features.weight_kg)

    start = time.perf_counter()

    if features.algorithm == Algorithm.RULE_BASED:
        label = recommend_workout_split(features.fitness_goal.upper(), features.activity_level.upper(), bmi)
    elif features.algorithm == Algorithm.DECISION_TREE:
        label = _predict_ml(features, "workout", "decision_tree", bmi)
    else:
        label = _predict_ml(features, "workout", "random_forest", bmi)

    elapsed_ms = (time.perf_counter() - start) * 1000

    plan = get_workout_exercises(
        label=label,
        algorithm=features.algorithm.value,
        fitness_goal=features.fitness_goal.upper(),
        activity_level=features.activity_level.upper(),
        age=features.age,
        bmi=bmi,
        gender=features.gender.upper()
    )

    return RecommendationResponse(
        algorithm=features.algorithm.value,
        label=label,
        execution_time_ms=round(elapsed_ms, 3),
        plan=plan,
    )


@app.post("/recommend/diet", response_model=RecommendationResponse)
def recommend_diet(features: MemberFeatures):
    _validate_categoricals(features)
    bmi = _compute_bmi(features.height_cm, features.weight_kg)

    start = time.perf_counter()

    if features.algorithm == Algorithm.RULE_BASED:
        label = recommend_diet_type(features.fitness_goal.upper(), features.activity_level.upper(), bmi)
    elif features.algorithm == Algorithm.DECISION_TREE:
        label = _predict_ml(features, "diet", "decision_tree", bmi)
    else:
        label = _predict_ml(features, "diet", "random_forest", bmi)

    elapsed_ms = (time.perf_counter() - start) * 1000

    pref = features.dietary_preference if features.dietary_preference else "NON_VEGETARIAN"

    plan = get_diet_meals(
        label=label,
        algorithm=features.algorithm.value,
        fitness_goal=features.fitness_goal.upper(),
        activity_level=features.activity_level.upper(),
        weight_kg=features.weight_kg,
        height_cm=features.height_cm,
        age=features.age,
        gender=features.gender.upper(),
        dietary_preference=pref
    )

    return RecommendationResponse(
        algorithm=features.algorithm.value,
        label=label,
        execution_time_ms=round(elapsed_ms, 3),
        plan=plan,
    )

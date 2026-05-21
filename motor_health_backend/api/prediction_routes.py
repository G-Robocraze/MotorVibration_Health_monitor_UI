from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
import json

from db import get_db
from models import PredictionResult
from services.prediction_service import run_analysis, run_dataset_analysis

router = APIRouter(prefix="/api/predictions", tags=["Predictions"])


class AnalysisPayload(BaseModel):
    motor_id: int
    sample_limit: int = 1024


class DatasetAnalysisPayload(BaseModel):
    motor_id: int
    dataset_id: int
    sample_limit: int = 1024


def _serialize_prediction(prediction, features, context: dict):
    actions = []
    if getattr(prediction, "recommendation_actions_json", None):
        try:
            actions = json.loads(prediction.recommendation_actions_json)
        except json.JSONDecodeError:
            actions = []
    return {
        "id": prediction.id,
        "predicted_condition": prediction.predicted_condition,
        "confidence": prediction.confidence,
        "anomaly_score": prediction.anomaly_score,
        "severity": prediction.severity,
        "health_score": prediction.health_score,
        "recommendation_title": prediction.recommendation_title,
        "recommendation": prediction.recommendation,
        "recommendation_actions": actions,
        "explanation": prediction.explanation,
        "feature_snapshot": features,
        "created_at": prediction.created_at.isoformat(),
        **context,
    }


@router.post("/run-analysis")
def run_prediction(payload: AnalysisPayload, db: Session = Depends(get_db)):
    try:
        prediction, features, context = run_analysis(db, payload.motor_id, payload.sample_limit)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return _serialize_prediction(prediction, features, context)


@router.post("/run-dataset-analysis")
def run_saved_dataset_prediction(payload: DatasetAnalysisPayload, db: Session = Depends(get_db)):
    try:
        prediction, features, context = run_dataset_analysis(db, payload.motor_id, payload.dataset_id, payload.sample_limit)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return _serialize_prediction(prediction, features, context)


@router.get("/latest")
def latest_prediction(motor_id: int, db: Session = Depends(get_db)):
    prediction = (
        db.query(PredictionResult)
        .filter(PredictionResult.motor_id == motor_id)
        .order_by(PredictionResult.created_at.desc())
        .first()
    )
    if prediction is None:
        return None
    return _serialize_prediction(prediction, {}, {})


@router.get("/history")
def prediction_history(motor_id: int, db: Session = Depends(get_db)):
    predictions = (
        db.query(PredictionResult)
        .filter(PredictionResult.motor_id == motor_id)
        .order_by(PredictionResult.created_at.desc())
        .limit(25)
        .all()
    )
    return [_serialize_prediction(prediction, {}, {}) for prediction in predictions]

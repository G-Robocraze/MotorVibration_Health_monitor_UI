import json

import os

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db import get_db
from models import Dataset, ModelVersion
from services.training_service import train_model_version

router = APIRouter(prefix="/api/training", tags=["Training"])


class TrainingPayload(BaseModel):
    motor_id: int
    dataset_ids: list[int]
    model_name: str
    model_type: str
    task_type: str


@router.post("/jobs")
def create_training_job(payload: TrainingPayload, db: Session = Depends(get_db)):
    datasets = (
        db.query(Dataset)
        .filter(Dataset.motor_id == payload.motor_id)
        .filter(Dataset.id.in_(payload.dataset_ids))
        .all()
    )
    if not datasets:
        raise HTTPException(status_code=400, detail="No datasets were selected for training")
    try:
        record = train_model_version(db, payload.motor_id, payload.model_name, payload.model_type, payload.task_type, datasets)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return record


@router.get("/jobs")
def list_models(motor_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(ModelVersion).order_by(ModelVersion.created_at.desc())
    if motor_id is not None:
        query = query.filter(ModelVersion.motor_id == motor_id)
    records = query.all()
    return [
        {
            "id": record.id,
            "motor_id": record.motor_id,
            "model_name": record.model_name,
            "model_type": record.model_type,
            "task_type": record.task_type,
            "feature_schema_version": record.feature_schema_version,
            "status": record.status,
            "metrics": json.loads(record.metrics_json) if record.metrics_json else {},
            "created_at": record.created_at.isoformat(),
        }
        for record in records
    ]


@router.delete("/jobs/{model_id}")
def delete_model(model_id: int, db: Session = Depends(get_db)):
    record = db.query(ModelVersion).filter(ModelVersion.id == model_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Model not found")
    if record.model_path and os.path.exists(record.model_path):
        os.remove(record.model_path)
    if record.scaler_path and os.path.exists(record.scaler_path):
        os.remove(record.scaler_path)
    db.delete(record)
    db.commit()
    return {"message": "Model deleted"}

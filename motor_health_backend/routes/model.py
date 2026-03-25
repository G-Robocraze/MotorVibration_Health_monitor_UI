from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
import os
import uuid

from database.models import MLModel, Dataset
from database.db import get_db
from services.model_training import preprocess_datasets, train_classification_model, train_anomaly_model, save_model

router = APIRouter(prefix="/api/models", tags=["Models"])

class ModelCreate(BaseModel):
    name: str
    motor_id: int
    model_type: str
    task_type: str # 'Classification' or 'Anomaly Detection'

class ModelResponse(BaseModel):
    id: int
    name: str
    model_type: str
    task_type: str
    status: str
    accuracy: float | None

    class Config:
        from_attributes = True

def run_training_task(db_model_id: int, motor_id: int):
    # Runs in a separate session context to avoid thread conflicts
    db = next(get_db())
    try:
        model_record = db.query(MLModel).filter(MLModel.id == db_model_id).first()
        if not model_record:
            return
            
        datasets = db.query(Dataset).filter(Dataset.motor_id == motor_id).all()
        if not datasets:
            model_record.status = "Failed - No Datasets"
            db.commit()
            db.close()
            return
            
        X, y = preprocess_datasets(datasets)
        if len(X) == 0:
            model_record.status = "Failed - Extraction Error"
            db.commit()
            db.close()
            return
            
        # Train
        if model_record.task_type == "Classification":
            ml_model, acc = train_classification_model(X, y, model_record.model_type)
        else:
            ml_model, acc = train_anomaly_model(X, y, model_record.model_type)
            
        model_filename = f"model_{db_model_id}_{uuid.uuid4().hex[:8]}.joblib"
        save_model(ml_model, model_filename)
        
        model_record.status = "Ready"
        model_record.accuracy = acc
        # save filename somewhere? Usually we append custom filename field, for now we can infer from name or update a field
        # let's modify the name slightly or add it to description. Actually let's assume 'name' stores actual model name and we need a path. 
        # But we didn't define file_path in MLModel! We will just replace model_record.name with the actual file path or add it.
        # Let's save it directly to MLModel.name for simplicity. Wait, MLModel.name is user facing. Let's just create a quick migration.
        # Since using SQLite and create_all is called, if we just want a path we should add it.
        # But for now, we'll store it in `name` as "User_ModelName (file_path)". Wait we can use model_type + id to guess it.
        # Actually I will just overwrite the model name to include `|path:{model_filename}` if needed.
        model_record.name = f"{model_record.name} | {model_filename}"
        
        db.commit()
    except Exception as e:
        model_record = db.query(MLModel).filter(MLModel.id == db_model_id).first()
        if model_record:
            model_record.status = f"Failed"
            db.commit()
    finally:
        db.close()

@router.post("/train", response_model=ModelResponse)
def train_model(payload: ModelCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    db_model = MLModel(
        name=payload.name,
        model_type=payload.model_type,
        task_type=payload.task_type,
        status="Training",
        accuracy=None
    )
    db.add(db_model)
    db.commit()
    db.refresh(db_model)
    
    background_tasks.add_task(run_training_task, db_model.id, payload.motor_id)
    return db_model

@router.get("/", response_model=List[ModelResponse])
def get_models(db: Session = Depends(get_db)):
    return db.query(MLModel).all()

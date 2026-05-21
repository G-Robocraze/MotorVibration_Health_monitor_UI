import os
import shutil

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db import get_db
from models import AudioCalibrationProfile, Dataset, ModelVersion, Motor, PredictionResult
from services.acquisition_service import acquisition_service

router = APIRouter(prefix="/api/motors", tags=["Motors"])


class MotorPayload(BaseModel):
    name: str
    motor_type: str
    voltage: str | None = None
    rated_rpm: int | None = None
    description: str | None = None


@router.get("")
def list_motors(db: Session = Depends(get_db)):
    motors = db.query(Motor).order_by(Motor.created_at.desc()).all()
    response = []
    for motor in motors:
        latest_prediction = (
            db.query(PredictionResult)
            .filter(PredictionResult.motor_id == motor.id)
            .order_by(PredictionResult.created_at.desc())
            .first()
        )
        dataset_count = db.query(Dataset).filter(Dataset.motor_id == motor.id).count()
        ready_model = (
            db.query(ModelVersion)
            .filter(ModelVersion.motor_id == motor.id)
            .filter(ModelVersion.status == "ready")
            .order_by(ModelVersion.created_at.desc())
            .first()
        )
        response.append(
            {
                "id": motor.id,
                "name": motor.name,
                "motor_type": motor.motor_type,
                "voltage": motor.voltage,
                "rated_rpm": motor.rated_rpm,
                "description": motor.description,
                "latest_health_score": latest_prediction.health_score if latest_prediction else None,
                "latest_prediction": latest_prediction.predicted_condition if latest_prediction else None,
                "dataset_count": dataset_count,
                "model_status": ready_model.status if ready_model else "not trained",
                "created_at": motor.created_at.isoformat(),
            }
        )
    return response


@router.post("")
def create_motor(payload: MotorPayload, db: Session = Depends(get_db)):
    motor = Motor(**payload.model_dump())
    db.add(motor)
    db.commit()
    db.refresh(motor)
    return motor


@router.put("/{motor_id}")
def update_motor(motor_id: int, payload: MotorPayload, db: Session = Depends(get_db)):
    motor = db.query(Motor).filter(Motor.id == motor_id).first()
    if motor is None:
        raise HTTPException(status_code=404, detail="Motor not found")
    for key, value in payload.model_dump().items():
        setattr(motor, key, value)
    db.commit()
    db.refresh(motor)
    return motor


@router.delete("/{motor_id}")
def delete_motor(motor_id: int, db: Session = Depends(get_db)):
    motor = db.query(Motor).filter(Motor.id == motor_id).first()
    if motor is None:
        raise HTTPException(status_code=404, detail="Motor not found")

    datasets = db.query(Dataset).filter(Dataset.motor_id == motor_id).all()
    for dataset in datasets:
        shutil.rmtree(dataset.dataset_path, ignore_errors=True)
        db.delete(dataset)
    model_records = db.query(ModelVersion).filter(ModelVersion.motor_id == motor_id).all()
    for model_record in model_records:
        if model_record.model_path and os.path.exists(model_record.model_path):
            os.remove(model_record.model_path)
        if model_record.scaler_path and os.path.exists(model_record.scaler_path):
            os.remove(model_record.scaler_path)
        db.delete(model_record)
    calibration_records = db.query(AudioCalibrationProfile).filter(AudioCalibrationProfile.motor_id == motor_id).all()
    for calibration_record in calibration_records:
        calibration_dir = os.path.dirname(calibration_record.file_path) if calibration_record.file_path else None
        if calibration_dir and os.path.exists(calibration_dir):
            shutil.rmtree(calibration_dir, ignore_errors=True)
        db.delete(calibration_record)
    db.query(PredictionResult).filter(PredictionResult.motor_id == motor_id).delete(synchronize_session=False)
    db.delete(motor)
    db.commit()
    return {"message": "Motor and related records deleted"}


@router.post("/{motor_id}/select")
def select_motor(motor_id: int, db: Session = Depends(get_db)):
    motor = db.query(Motor).filter(Motor.id == motor_id).first()
    if motor is None:
        raise HTTPException(status_code=404, detail="Motor not found")
    acquisition_service.set_active_motor(motor_id)
    return {"message": "Active motor selected", "motor_id": motor_id}

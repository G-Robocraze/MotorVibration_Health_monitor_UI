from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List

from database.models import Motor
from database.db import get_db

router = APIRouter(prefix="/api/motors", tags=["Motors"])

class MotorCreate(BaseModel):
    name: str
    category: str
    description: str

class MotorResponse(MotorCreate):
    id: int

    class Config:
        from_attributes = True

@router.post("/", response_model=MotorResponse)
def create_motor(motor: MotorCreate, db: Session = Depends(get_db)):
    db_motor = Motor(**motor.model_dump())
    db.add(db_motor)
    db.commit()
    db.refresh(db_motor)
    return db_motor

@router.get("/", response_model=List[MotorResponse])
def get_motors(db: Session = Depends(get_db)):
    return db.query(Motor).all()

@router.delete("/{motor_id}")
def delete_motor(motor_id: int, db: Session = Depends(get_db)):
    motor = db.query(Motor).filter(Motor.id == motor_id).first()
    if not motor:
        raise HTTPException(status_code=404, detail="Motor not found")
    db.delete(motor)
    db.commit()
    return {"message": "Motor deleted successfully"}

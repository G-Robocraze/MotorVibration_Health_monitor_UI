import os
import shutil
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel

from database.models import Dataset, Motor
from database.db import get_db

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])

DATASET_DIR = "storage/datasets"
os.makedirs(DATASET_DIR, exist_ok=True)

class DatasetResponse(BaseModel):
    id: int
    motor_id: int
    filename: str
    file_type: str
    label: str

    class Config:
        from_attributes = True

@router.post("/upload", response_model=DatasetResponse)
async def upload_dataset(
    motor_id: int = Form(...),
    label: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    motor = db.query(Motor).filter(Motor.id == motor_id).first()
    if not motor:
        raise HTTPException(status_code=404, detail="Motor not found")

    # Generate a unique filename
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["csv", "wav"]:
        raise HTTPException(status_code=400, detail="Invalid file type. Only CSV or WAV allowed.")
    
    unique_filename = f"{uuid.uuid4().hex}.{ext}"
    file_path = os.path.join(DATASET_DIR, unique_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    db_dataset = Dataset(
        motor_id=motor_id,
        filename=unique_filename,
        file_type=ext,
        label=label
    )
    db.add(db_dataset)
    db.commit()
    db.refresh(db_dataset)
    
    return db_dataset

@router.get("/", response_model=List[DatasetResponse])
def get_datasets(db: Session = Depends(get_db)):
    return db.query(Dataset).all()

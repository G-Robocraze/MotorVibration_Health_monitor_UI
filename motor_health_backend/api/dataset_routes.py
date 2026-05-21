import json
import os
import shutil
import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db import get_db
from models import Dataset, Motor
from services.dataset_service import dataset_recorder

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])


class CollectionPayload(BaseModel):
    motor_id: int
    condition_label: str
    speed_label: str
    duration_sec: int
    sampling_rate: float = 1000.0


@router.get("")
def list_datasets(motor_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Dataset).order_by(Dataset.created_at.desc())
    if motor_id is not None:
        query = query.filter(Dataset.motor_id == motor_id)
    return query.all()


@router.post("/collection/start")
def start_collection(payload: CollectionPayload, db: Session = Depends(get_db)):
    motor = db.query(Motor).filter(Motor.id == payload.motor_id).first()
    if motor is None:
        raise HTTPException(status_code=404, detail="Motor not found")
    active = dataset_recorder.start(
        motor={"id": motor.id, "name": motor.name},
        condition_label=payload.condition_label,
        speed_label=payload.speed_label,
        duration_sec=payload.duration_sec,
        sampling_rate=payload.sampling_rate,
    )
    return active


@router.post("/collection/pause")
def pause_collection():
    dataset_recorder.pause()
    return {"message": "Collection paused"}


@router.post("/collection/resume")
def resume_collection():
    dataset_recorder.resume()
    return {"message": "Collection resumed"}


@router.post("/collection/stop")
def stop_collection(db: Session = Depends(get_db)):
    active = dataset_recorder.stop()
    if active is None:
        raise HTTPException(status_code=404, detail="No active collection")

    metadata_path = active["metadata_path"]
    with open(metadata_path, "r", encoding="utf-8") as metadata_file:
        metadata = json.load(metadata_file)
    metadata["ended_at"] = int(time.time() * 1000)
    metadata["packet_count"] = active["packet_count"]
    metadata["dropped_packet_count"] = active["dropped_packet_count"]
    with open(metadata_path, "w", encoding="utf-8") as metadata_file:
        json.dump(metadata, metadata_file, indent=2)

    dataset = Dataset(
        motor_id=active["motor"]["id"],
        condition_label=active["condition_label"],
        speed_label=active["speed_label"],
        duration_sec=active["duration_sec"],
        sampling_rate=active["sampling_rate"],
        dataset_path=active["dataset_dir"],
        raw_file_path=active["combined_path"],
        feature_file_path=os.path.join(active["dataset_dir"], "features.csv"),
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    return dataset


@router.post("/collection/discard")
def discard_collection():
    active = dataset_recorder.stop()
    if active is None:
        raise HTTPException(status_code=404, detail="No active collection")
    shutil.rmtree(active["dataset_dir"], ignore_errors=True)
    return {"message": "Collection discarded"}


@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: int, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found")
    shutil.rmtree(dataset.dataset_path, ignore_errors=True)
    db.delete(dataset)
    db.commit()
    return {"message": "Dataset deleted"}

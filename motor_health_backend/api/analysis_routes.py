import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db import get_db
from models import AudioCalibrationProfile, Motor
from services.acquisition_service import acquisition_service
from services.audio_calibration_service import audio_calibration_recorder, get_latest_audio_profile

router = APIRouter(prefix="/api/analysis", tags=["Analysis"])


class AudioCalibrationPayload(BaseModel):
    motor_id: int
    duration_sec: int = 15


def _serialize_active_calibration(active):
    if active is None:
        return None
    return {
        "motor_id": active["motor"]["id"],
        "motor_name": active["motor"]["name"],
        "duration_sec": active["duration_sec"],
        "started_at": active["started_at"],
        "state": active["state"],
        "packet_count": active["packet_count"],
    }


@router.get("/live-window")
def live_window(motor_id: int):
    return acquisition_service.live_snapshot(motor_id)


@router.get("/audio-calibration")
def latest_audio_calibration(motor_id: int, db: Session = Depends(get_db)):
    profile = get_latest_audio_profile(db, motor_id)
    if profile is None:
        return {"active": _serialize_active_calibration(audio_calibration_recorder.active), "profile": None}
    return {
        "active": _serialize_active_calibration(audio_calibration_recorder.active),
        "profile": {
            "id": profile.id,
            "motor_id": profile.motor_id,
            "duration_sec": profile.duration_sec,
            "sample_count": profile.sample_count,
            "file_path": profile.file_path,
            "profile": json.loads(profile.profile_json),
            "created_at": profile.created_at.isoformat(),
        },
    }


@router.post("/audio-calibration/start")
def start_audio_calibration(payload: AudioCalibrationPayload, db: Session = Depends(get_db)):
    motor = db.query(Motor).filter(Motor.id == payload.motor_id).first()
    if motor is None:
        raise HTTPException(status_code=404, detail="Motor not found")
    active = audio_calibration_recorder.start({"id": motor.id, "name": motor.name}, payload.duration_sec)
    return _serialize_active_calibration(active)


@router.post("/audio-calibration/stop")
def stop_audio_calibration(db: Session = Depends(get_db)):
    active = audio_calibration_recorder.stop()
    if active is None:
        raise HTTPException(status_code=404, detail="No active audio calibration")

    record = AudioCalibrationProfile(
        motor_id=active["motor"]["id"],
        duration_sec=active["duration_sec"],
        sample_count=active["packet_count"],
        file_path=active["profile_path"],
        profile_json=json.dumps(active["profile"]),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {
        "id": record.id,
        "motor_id": record.motor_id,
        "duration_sec": record.duration_sec,
        "sample_count": record.sample_count,
        "file_path": record.file_path,
        "profile": json.loads(record.profile_json),
        "created_at": record.created_at.isoformat(),
    }


@router.post("/audio-calibration/discard")
def discard_audio_calibration():
    active = audio_calibration_recorder.discard()
    if active is None:
        raise HTTPException(status_code=404, detail="No active audio calibration")
    return {"message": "Ambient audio calibration discarded"}

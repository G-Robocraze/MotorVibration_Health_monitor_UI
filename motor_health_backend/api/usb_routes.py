import asyncio

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db import get_db
from models import Motor, USBSession
from services.acquisition_service import acquisition_service
from services.usb_serial_service import usb_serial_service

router = APIRouter(prefix="/api/usb", tags=["USB"])


class ConnectPayload(BaseModel):
    motor_id: int
    port: str
    baud_rate: int = 921600


class CommandPayload(BaseModel):
    command: str


@router.get("/ports")
def scan_ports():
    return {"ports": usb_serial_service.scan_ports()}


@router.get("/status")
def usb_status():
    return usb_serial_service.status()


@router.post("/connect")
def connect_usb(payload: ConnectPayload, db: Session = Depends(get_db)):
    motor = db.query(Motor).filter(Motor.id == payload.motor_id).first()
    if motor is None:
        raise HTTPException(status_code=404, detail="Motor not found")

    acquisition_service.set_active_motor(payload.motor_id)
    try:
        status = usb_serial_service.connect(payload.port, payload.baud_rate)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    session = USBSession(port=payload.port, baud_rate=payload.baud_rate, status="connected")
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"session_id": session.id, **status}


@router.post("/disconnect")
def disconnect_usb(db: Session = Depends(get_db)):
    usb_serial_service.disconnect()
    session = db.query(USBSession).order_by(USBSession.started_at.desc()).first()
    if session is not None and session.status == "connected":
        session.status = "disconnected"
        session.ended_at = session.started_at
        db.commit()
    return usb_serial_service.status()


@router.post("/command")
def send_usb_command(payload: CommandPayload):
    try:
        usb_serial_service.send_command(payload.command)
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"message": "Command sent", "command": payload.command}


@router.websocket("/ws/live/{motor_id}")
async def live_usb_stream(websocket: WebSocket, motor_id: int):
    await websocket.accept()
    try:
        while True:
            await websocket.send_json(acquisition_service.live_snapshot(motor_id))
            await asyncio.sleep(0.25)
    except (WebSocketDisconnect, RuntimeError, AssertionError):
        return
    except Exception:
        return

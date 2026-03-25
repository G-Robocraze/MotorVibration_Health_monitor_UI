import pandas as pd
import librosa
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from database.models import MLModel
from database.db import get_db
from services.anomaly_detection import load_ml_model, predict_from_signal

router = APIRouter(prefix="/api/inference", tags=["Inference"])

@router.post("/predict")
async def predict(
    model_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    db_model = db.query(MLModel).filter(MLModel.id == model_id).first()
    if not db_model:
        raise HTTPException(status_code=404, detail="Model not found")
        
    if db_model.status != "Ready":
        raise HTTPException(status_code=400, detail="Model is not ready for inference")
        
    # Extract filename from "ModelName | file_path"
    try:
        model_filename = db_model.name.split(" | ")[-1]
        model = load_ml_model(model_filename)
    except:
        model = None
        
    if not model:
        raise HTTPException(status_code=500, detail="Model file not found on disk")
        
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["csv", "wav"]:
        raise HTTPException(status_code=400, detail="Invalid file type")
        
    signal = None
    sample_rate = 1000
    if ext == "csv":
        df = pd.read_csv(file.file)
        if 'amplitude' in df.columns:
            signal = df['amplitude'].values
        else:
            # Fallback to last column
            signal = df.iloc[:, -1].values
    else:
        signal, sample_rate = librosa.load(file.file, sr=None)
        
    status, confidence = predict_from_signal(signal, sample_rate, ext, model, db_model.task_type)
    
    return {
        "status": status,
        "confidence": confidence
    }

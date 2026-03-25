import joblib
import pandas as pd
import numpy as np
import os
import librosa
from services.feature_extraction import extract_vibration_features, extract_audio_features

MODEL_DIR = "storage/models"

def load_ml_model(model_filename: str):
    path = os.path.join(MODEL_DIR, model_filename)
    if not os.path.exists(path):
        return None
    return joblib.load(path)

def predict_from_signal(signal: np.ndarray, sample_rate: int, file_type: str, model, task_type: str):
    if file_type == 'csv':
        features = extract_vibration_features(signal, sample_rate)
    else:
        features = extract_audio_features(signal, sample_rate)
        
    X_pred = np.array([list(features.values())])
    raw_pred = model.predict(X_pred)[0]
    
    # Probability or confidence
    confidence = 0.0
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(X_pred)[0]
        confidence = float(max(probs))
    elif hasattr(model, "decision_function"):
        score = model.decision_function(X_pred)[0]
        # Normalize score rudimentary
        confidence = float(1 / (1 + np.exp(-score)))
        
    if task_type == 'Classification':
        status = str(raw_pred)
    else:
        # Anomaly Detection: 1 is normal, -1 is anomaly
        status = "Normal" if raw_pred == 1 else "Fault Detected"
        
    return status, confidence

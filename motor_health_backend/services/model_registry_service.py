import json
import os

import joblib

from db import MODEL_STORAGE_DIR


def motor_model_dir(motor_id: int):
    path = os.path.join(MODEL_STORAGE_DIR, f"motor_{motor_id}")
    os.makedirs(path, exist_ok=True)
    return path


def save_model_artifacts(motor_id: int, model_name: str, model, scaler, metrics: dict):
    model_dir = motor_model_dir(motor_id)
    slug = model_name.lower().replace(" ", "_")
    model_path = os.path.join(model_dir, f"{slug}.joblib")
    scaler_path = os.path.join(model_dir, f"{slug}_scaler.joblib")
    metrics_path = os.path.join(model_dir, f"{slug}_metrics.json")

    joblib.dump(model, model_path)
    if scaler is not None:
        joblib.dump(scaler, scaler_path)
    with open(metrics_path, "w", encoding="utf-8") as file_handle:
        json.dump(metrics, file_handle, indent=2)

    return model_path, scaler_path if scaler is not None else None, metrics_path


def load_model_artifacts(model_path: str, scaler_path: str | None):
    model = joblib.load(model_path)
    scaler = joblib.load(scaler_path) if scaler_path and os.path.exists(scaler_path) else None
    return model, scaler

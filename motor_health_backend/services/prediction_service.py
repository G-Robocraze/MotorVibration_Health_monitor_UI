import json
import os
import time

import joblib
import numpy as np
import pandas as pd

from db import PREDICTION_STORAGE_DIR
from models import Dataset, ModelVersion, PredictionResult
from services.acquisition_service import acquisition_service
from services.audio_calibration_service import get_latest_audio_profile
from services.feature_extraction_service import extract_feature_vector
from services.recommendation_service import build_recommendation_bundle, derive_severity


def _health_score_from_prediction(condition: str, confidence: float):
    base = 95.0 if "normal" in condition.lower() or "idle" in condition.lower() else 55.0
    return float(max(0.0, min(100.0, base + (confidence * 20.0) - 10.0)))


def _resolve_model_record(db, motor_id: int):
    model_record = (
        db.query(ModelVersion)
        .filter(ModelVersion.motor_id == motor_id)
        .filter(ModelVersion.status == "ready")
        .order_by(ModelVersion.created_at.desc())
        .first()
    )
    if model_record is None:
        raise ValueError("No ready model exists for this motor")
    return model_record


def _load_dataset_signals(dataset: Dataset, sample_limit: int):
    dataset_path = dataset.raw_file_path or os.path.join(dataset.dataset_path, "combined_raw.csv")
    if not os.path.exists(dataset_path):
        raise ValueError(f"Dataset {dataset.id} is missing combined raw sensor data")

    dataframe = pd.read_csv(dataset_path)
    if dataframe.empty:
        raise ValueError(f"Dataset {dataset.id} does not contain any samples")

    if sample_limit > 0:
        dataframe = dataframe.tail(sample_limit)

    vibration = np.sqrt(dataframe["ax"] ** 2 + dataframe["ay"] ** 2 + dataframe["az"] ** 2).tolist()
    audio = dataframe["mic"].astype(float).tolist()
    timestamps = dataframe["timestamp"].astype(int).tolist()
    return timestamps, vibration, audio


def _predict_from_signals(db, motor_id: int, timestamps, vibration, audio, sampling_rate: float):
    if not timestamps:
        raise ValueError("No samples are available for analysis")

    model_record = _resolve_model_record(db, motor_id)
    audio_calibration_profile = get_latest_audio_profile(db, motor_id)

    features, _ = extract_feature_vector(
        vibration,
        audio,
        sampling_rate=sampling_rate,
        audio_calibration_profile=audio_calibration_profile,
    )
    feature_values = np.array([list(features.values())], dtype=float)

    estimator = joblib.load(model_record.model_path)
    scaler = joblib.load(model_record.scaler_path) if model_record.scaler_path and os.path.exists(model_record.scaler_path) else None
    if scaler is not None:
        feature_values = scaler.transform(feature_values)

    predicted_condition = "Unknown Anomaly"
    confidence = 0.5
    anomaly_score = None

    if model_record.task_type == "Anomaly Detection":
        score = estimator.decision_function(feature_values)[0] if hasattr(estimator, "decision_function") else 0.0
        anomaly_score = float(score)
        predicted_condition = "Normal" if score >= 0 else "Unknown Anomaly"
        confidence = float(min(1.0, max(0.0, abs(score))))
    elif model_record.task_type == "Health Score Regression":
        predicted_health = float(estimator.predict(feature_values)[0])
        predicted_condition = "Normal" if predicted_health >= 80 else "Service Recommended"
        confidence = max(0.0, min(1.0, predicted_health / 100.0))
    else:
        predicted_condition = str(estimator.predict(feature_values)[0])
        if hasattr(estimator, "predict_proba"):
            confidence = float(np.max(estimator.predict_proba(feature_values)[0]))

    health_score = _health_score_from_prediction(predicted_condition, confidence)
    severity = derive_severity(health_score)
    recommendation_bundle = build_recommendation_bundle(predicted_condition, features, health_score)

    prediction = PredictionResult(
        motor_id=motor_id,
        model_id=model_record.id,
        timestamp=int(time.time() * 1000),
        predicted_condition=predicted_condition,
        confidence=confidence,
        anomaly_score=anomaly_score,
        severity=severity,
        health_score=health_score,
        recommendation_title=recommendation_bundle["title"],
        recommendation=recommendation_bundle["summary"],
        recommendation_actions_json=json.dumps(recommendation_bundle["actions"]),
        explanation=recommendation_bundle["explanation"],
    )
    db.add(prediction)
    db.commit()
    db.refresh(prediction)

    prediction_dir = os.path.join(PREDICTION_STORAGE_DIR, f"motor_{motor_id}")
    os.makedirs(prediction_dir, exist_ok=True)
    with open(os.path.join(prediction_dir, f"prediction_{prediction.timestamp}.json"), "w", encoding="utf-8") as file_handle:
        json.dump(
            {
                "predicted_condition": prediction.predicted_condition,
                "confidence": prediction.confidence,
                "anomaly_score": prediction.anomaly_score,
                "severity": prediction.severity,
                "health_score": prediction.health_score,
                "recommendation_title": prediction.recommendation_title,
                "recommendation": prediction.recommendation,
                "recommendation_actions": recommendation_bundle["actions"],
                "explanation": prediction.explanation,
            },
            file_handle,
            indent=2,
        )

    return prediction, features


def run_analysis(db, motor_id: int, sample_limit: int):
    timestamps, vibration, audio = acquisition_service.latest_window(motor_id, sample_limit)
    if not timestamps:
        raise ValueError("No buffered USB data is available for this motor")

    prediction, features = _predict_from_signals(db, motor_id, timestamps, vibration, audio, sampling_rate=1000)
    return prediction, features, {
        "analysis_source": "live_usb_buffer",
        "sample_count": len(timestamps),
        "window_start": timestamps[0],
        "window_end": timestamps[-1],
    }


def run_dataset_analysis(db, motor_id: int, dataset_id: int, sample_limit: int):
    dataset = (
        db.query(Dataset)
        .filter(Dataset.id == dataset_id)
        .filter(Dataset.motor_id == motor_id)
        .first()
    )
    if dataset is None:
        raise ValueError("Selected dataset was not found for this motor")

    timestamps, vibration, audio = _load_dataset_signals(dataset, sample_limit)
    sampling_rate = float(dataset.sampling_rate or 1000.0)
    prediction, features = _predict_from_signals(db, motor_id, timestamps, vibration, audio, sampling_rate=sampling_rate)
    return prediction, features, {
        "analysis_source": "saved_dataset",
        "sample_count": len(timestamps),
        "window_start": timestamps[0],
        "window_end": timestamps[-1],
        "dataset": {
            "id": dataset.id,
            "condition_label": dataset.condition_label,
            "speed_label": dataset.speed_label,
            "duration_sec": dataset.duration_sec,
        },
    }

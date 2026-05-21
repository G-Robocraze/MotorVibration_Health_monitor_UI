import csv
import json
import os

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

from ml.evaluation import classification_metrics, regression_metrics
from ml.feature_schemas import FEATURE_SCHEMA_VERSION
from ml.pipelines import build_pipeline
from models import Dataset, ModelVersion
from services.audio_calibration_service import get_latest_audio_profile
from services.feature_extraction_service import extract_feature_vector
from services.model_registry_service import save_model_artifacts


def _load_combined_raw(dataset: Dataset):
    path = os.path.join(dataset.dataset_path, "combined_raw.csv")
    if not os.path.exists(path):
        raise FileNotFoundError(f"Missing combined raw file for dataset {dataset.id}")
    return pd.read_csv(path)


def _windowed_features(dataframe: pd.DataFrame, sampling_rate: float, audio_calibration_profile=None):
    window_size = min(max(256, int(sampling_rate)), len(dataframe))
    step = max(window_size // 2, 1)
    rows = []
    for start in range(0, max(len(dataframe) - window_size + 1, 1), step):
        window = dataframe.iloc[start:start + window_size]
        if len(window) < 32:
            continue
        features, _ = extract_feature_vector(
            vibration_signal=np.sqrt(window["ax"] ** 2 + window["ay"] ** 2 + window["az"] ** 2).to_numpy(),
            audio_signal=window["mic"].to_numpy(),
            sampling_rate=sampling_rate,
            audio_calibration_profile=audio_calibration_profile,
        )
        rows.append(features)
    return pd.DataFrame(rows)


def build_training_matrix(datasets: list[Dataset], audio_calibration_profile=None):
    feature_frames = []
    labels = []
    scores = []
    for dataset in datasets:
        sampling_rate = float(dataset.sampling_rate or 1000)
        combined = _load_combined_raw(dataset)
        feature_frame = _windowed_features(combined, sampling_rate, audio_calibration_profile=audio_calibration_profile)
        if feature_frame.empty:
            continue
        feature_frames.append(feature_frame)
        labels.extend([dataset.condition_label] * len(feature_frame))
        heuristic_score = 95.0 if "normal" in dataset.condition_label.lower() or "idle" in dataset.condition_label.lower() else 55.0
        scores.extend([heuristic_score] * len(feature_frame))

        feature_path = os.path.join(dataset.dataset_path, "features.csv")
        feature_frame.to_csv(feature_path, index=False)

    if not feature_frames:
        raise ValueError("No valid raw dataset windows were available for training")

    return pd.concat(feature_frames, ignore_index=True), labels, scores


def train_model_version(db, motor_id: int, model_name: str, model_type: str, task_type: str, datasets: list[Dataset]):
    audio_calibration_profile = get_latest_audio_profile(db, motor_id)
    features, labels, scores = build_training_matrix(datasets, audio_calibration_profile=audio_calibration_profile)
    pipeline = build_pipeline(model_type, task_type)

    if task_type == "Anomaly Detection":
        normal_mask = [label.lower() in {"normal", "idle", "half speed", "full speed"} for label in labels]
        train_x = features[np.array(normal_mask)]
        pipeline.fit(train_x)
        metrics = {"trained_on_normal_windows": int(train_x.shape[0])}
    elif task_type == "Health Score Regression":
        train_x, test_x, train_y, test_y = train_test_split(features, scores, test_size=0.2, random_state=42)
        pipeline.fit(train_x, train_y)
        predictions = pipeline.predict(test_x)
        metrics = regression_metrics(test_y, predictions)
    else:
        train_x, test_x, train_y, test_y = train_test_split(features, labels, test_size=0.2, random_state=42, stratify=labels)
        pipeline.fit(train_x, train_y)
        predictions = pipeline.predict(test_x)
        metrics = classification_metrics(test_y, predictions)

    scaler = pipeline.named_steps.get("scaler")
    estimator = pipeline.named_steps["model"]
    model_path, scaler_path, _ = save_model_artifacts(motor_id, model_name, estimator, scaler, metrics)

    record = ModelVersion(
        motor_id=motor_id,
        model_name=model_name,
        model_type=model_type,
        task_type=task_type,
        feature_schema_version=FEATURE_SCHEMA_VERSION,
        model_path=model_path,
        scaler_path=scaler_path,
        metrics_json=json.dumps(metrics),
        status="ready",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record

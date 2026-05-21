from datetime import datetime

from sqlalchemy import Column, DateTime, Float, Integer, String, Text

from db import Base


class Motor(Base):
    __tablename__ = "motors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    motor_type = Column(String, nullable=False, default="Custom Motor")
    voltage = Column(String, nullable=True)
    rated_rpm = Column(Integer, nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    motor_id = Column(Integer, index=True, nullable=False)
    condition_label = Column(String, nullable=False)
    speed_label = Column(String, nullable=True)
    duration_sec = Column(Integer, nullable=False, default=0)
    sampling_rate = Column(Float, nullable=True)
    dataset_path = Column(String, nullable=False)
    raw_file_path = Column(String, nullable=True)
    feature_file_path = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    motor_id = Column(Integer, index=True, nullable=False)
    model_name = Column(String, nullable=False)
    model_type = Column(String, nullable=False)
    task_type = Column(String, nullable=False)
    feature_schema_version = Column(String, nullable=False)
    model_path = Column(String, nullable=False)
    scaler_path = Column(String, nullable=True)
    metrics_json = Column(Text, nullable=True)
    status = Column(String, nullable=False, default="training")
    created_at = Column(DateTime, default=datetime.utcnow)


class PredictionResult(Base):
    __tablename__ = "prediction_results"

    id = Column(Integer, primary_key=True, index=True)
    motor_id = Column(Integer, index=True, nullable=False)
    model_id = Column(Integer, nullable=True)
    timestamp = Column(Integer, nullable=False)
    predicted_condition = Column(String, nullable=False)
    confidence = Column(Float, nullable=True)
    anomaly_score = Column(Float, nullable=True)
    severity = Column(String, nullable=True)
    health_score = Column(Float, nullable=True)
    recommendation_title = Column(String, nullable=True)
    recommendation = Column(Text, nullable=True)
    recommendation_actions_json = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class USBSession(Base):
    __tablename__ = "usb_sessions"

    id = Column(Integer, primary_key=True, index=True)
    port = Column(String, nullable=False)
    baud_rate = Column(Integer, nullable=False)
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at = Column(DateTime, nullable=True)
    packets_received = Column(Integer, nullable=False, default=0)
    packets_dropped = Column(Integer, nullable=False, default=0)
    status = Column(String, nullable=False, default="disconnected")


class FeatureSchema(Base):
    __tablename__ = "feature_schemas"

    id = Column(Integer, primary_key=True, index=True)
    version = Column(String, nullable=False, unique=True)
    feature_names = Column(Text, nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class AudioCalibrationProfile(Base):
    __tablename__ = "audio_calibration_profiles"

    id = Column(Integer, primary_key=True, index=True)
    motor_id = Column(Integer, index=True, nullable=False)
    duration_sec = Column(Integer, nullable=False, default=0)
    sample_count = Column(Integer, nullable=False, default=0)
    file_path = Column(String, nullable=False)
    profile_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

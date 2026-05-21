import os
import sqlite3

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = "sqlite:///./storage/motor_health.db"
STORAGE_DIR = "storage"
SQLITE_DB_PATH = os.path.join(STORAGE_DIR, "motor_health.db")
DATASET_STORAGE_DIR = os.path.join(STORAGE_DIR, "datasets")
MODEL_STORAGE_DIR = os.path.join(STORAGE_DIR, "models")
PREDICTION_STORAGE_DIR = os.path.join(STORAGE_DIR, "predictions")
CALIBRATION_STORAGE_DIR = os.path.join(STORAGE_DIR, "calibrations")

os.makedirs(STORAGE_DIR, exist_ok=True)
os.makedirs(DATASET_STORAGE_DIR, exist_ok=True)
os.makedirs(MODEL_STORAGE_DIR, exist_ok=True)
os.makedirs(PREDICTION_STORAGE_DIR, exist_ok=True)
os.makedirs(CALIBRATION_STORAGE_DIR, exist_ok=True)

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def init_db():
    from models import FeatureSchema

    Base.metadata.create_all(bind=engine)
    ensure_sqlite_schema()

    db = SessionLocal()
    try:
        default_schema = db.query(FeatureSchema).filter(FeatureSchema.version == "v1").first()
        if default_schema is None:
            db.add(
                FeatureSchema(
                    version="v1",
                    feature_names=(
                        "vib_mean,vib_rms,vib_peak,vib_peak_to_peak,vib_std,vib_variance,"
                        "vib_skewness,vib_kurtosis,vib_crest_factor,vib_impulse_factor,"
                        "vib_shape_factor,vib_clearance_factor,vib_zero_crossing_rate,"
                        "vib_dominant_frequency,vib_spectral_centroid,vib_spectral_bandwidth,"
                        "vib_spectral_rolloff,vib_spectral_entropy,vib_low_band_energy,"
                        "vib_mid_band_energy,vib_high_band_energy,vib_broadband_energy,"
                        "audio_rms,audio_peak,audio_energy,audio_zero_crossing_rate,"
                        "audio_short_time_energy,audio_variance,audio_crest_factor,"
                        "audio_dominant_frequency,audio_spectral_centroid,audio_spectral_bandwidth,"
                        "audio_spectral_rolloff,audio_spectral_flatness,audio_spectral_flux,"
                        "audio_spectral_entropy,audio_low_band_energy,audio_mid_band_energy,"
                        "audio_high_band_energy,vib_trend_rms,vib_trend_energy,audio_trend_energy"
                    ),
                    description="Baseline USB raw-signal feature schema for classical ML.",
                )
            )
            db.commit()
    finally:
        db.close()


def ensure_sqlite_schema():
    if not os.path.exists(SQLITE_DB_PATH):
        return

    conn = sqlite3.connect(SQLITE_DB_PATH)
    try:
        cursor = conn.cursor()

        cursor.execute("PRAGMA table_info(motors)")
        motor_columns = {row[1] for row in cursor.fetchall()}
        if "motor_type" not in motor_columns:
            cursor.execute("ALTER TABLE motors ADD COLUMN motor_type VARCHAR")
        if "voltage" not in motor_columns:
            cursor.execute("ALTER TABLE motors ADD COLUMN voltage VARCHAR")
        if "rated_rpm" not in motor_columns:
            cursor.execute("ALTER TABLE motors ADD COLUMN rated_rpm INTEGER")
        if "category" in motor_columns:
            cursor.execute(
                "UPDATE motors SET motor_type = COALESCE(NULLIF(motor_type, ''), category, 'Custom Motor')"
            )
        else:
            cursor.execute(
                "UPDATE motors SET motor_type = COALESCE(NULLIF(motor_type, ''), 'Custom Motor')"
            )

        cursor.execute("PRAGMA table_info(datasets)")
        dataset_columns = {row[1] for row in cursor.fetchall()}
        if dataset_columns:
            if "condition_label" not in dataset_columns:
                cursor.execute("ALTER TABLE datasets ADD COLUMN condition_label VARCHAR")
            if "speed_label" not in dataset_columns:
                cursor.execute("ALTER TABLE datasets ADD COLUMN speed_label VARCHAR")
            if "duration_sec" not in dataset_columns:
                cursor.execute("ALTER TABLE datasets ADD COLUMN duration_sec INTEGER")
            if "sampling_rate" not in dataset_columns:
                cursor.execute("ALTER TABLE datasets ADD COLUMN sampling_rate FLOAT")
            if "dataset_path" not in dataset_columns:
                cursor.execute("ALTER TABLE datasets ADD COLUMN dataset_path VARCHAR")
            if "raw_file_path" not in dataset_columns:
                cursor.execute("ALTER TABLE datasets ADD COLUMN raw_file_path VARCHAR")
            if "feature_file_path" not in dataset_columns:
                cursor.execute("ALTER TABLE datasets ADD COLUMN feature_file_path VARCHAR")
            if "label" in dataset_columns:
                cursor.execute(
                    "UPDATE datasets SET condition_label = COALESCE(NULLIF(condition_label, ''), label, 'Unknown')"
                )
            else:
                cursor.execute(
                    "UPDATE datasets SET condition_label = COALESCE(NULLIF(condition_label, ''), 'Unknown')"
                )

        cursor.execute("PRAGMA table_info(prediction_results)")
        prediction_columns = {row[1] for row in cursor.fetchall()}
        if prediction_columns:
            if "recommendation_title" not in prediction_columns:
                cursor.execute("ALTER TABLE prediction_results ADD COLUMN recommendation_title VARCHAR")
            if "recommendation_actions_json" not in prediction_columns:
                cursor.execute("ALTER TABLE prediction_results ADD COLUMN recommendation_actions_json TEXT")

        conn.commit()
    finally:
        conn.close()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

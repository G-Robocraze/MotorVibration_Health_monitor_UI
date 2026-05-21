from ml.anomaly_models import build_anomaly_model
from ml.classical_models import build_supervised_model
from ml.deep_models import unavailable_deep_model


def build_pipeline(model_type: str, task_type: str):
    if task_type == "Anomaly Detection":
        return build_anomaly_model(model_type)
    if model_type in {"1D CNN", "LSTM", "GRU", "CNN-LSTM", "Autoencoder", "XGBoost", "LightGBM"}:
        return unavailable_deep_model(model_type)
    return build_supervised_model(model_type, task_type)

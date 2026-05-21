from sklearn.ensemble import IsolationForest
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import OneClassSVM


def build_anomaly_model(model_type: str):
    if model_type == "IsolationForest":
        estimator = IsolationForest(random_state=42, contamination=0.1)
    elif model_type == "OneClassSVM":
        estimator = OneClassSVM(gamma="scale", nu=0.1)
    else:
        raise ValueError(f"Unsupported anomaly model: {model_type}")
    return Pipeline([("scaler", StandardScaler()), ("model", estimator)])

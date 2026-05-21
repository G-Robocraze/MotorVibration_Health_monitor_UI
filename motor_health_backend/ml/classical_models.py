from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC, SVR


def build_supervised_model(model_type: str, task_type: str):
    if task_type == "Health Score Regression":
        estimator = RandomForestRegressor(n_estimators=200, random_state=42) if model_type == "RandomForest" else SVR()
        return Pipeline([("scaler", StandardScaler()), ("model", estimator)])

    if model_type == "RandomForest":
        estimator = RandomForestClassifier(n_estimators=200, random_state=42)
    elif model_type == "SVM":
        estimator = SVC(probability=True)
    else:
        raise ValueError(f"Unsupported classical model: {model_type}")
    return Pipeline([("scaler", StandardScaler()), ("model", estimator)])

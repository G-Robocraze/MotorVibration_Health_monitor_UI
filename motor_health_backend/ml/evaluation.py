from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error


def classification_metrics(y_true, y_pred):
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "f1_weighted": float(f1_score(y_true, y_pred, average="weighted")),
    }


def regression_metrics(y_true, y_pred):
    mae = float(mean_absolute_error(y_true, y_pred))
    return {"mae": mae, "health_score_accuracy_proxy": max(0.0, 1.0 - mae / 100.0)}

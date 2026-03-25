import pandas as pd
import numpy as np
import os
import joblib
import librosa
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.svm import SVC, OneClassSVM
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from services.feature_extraction import extract_vibration_features, extract_audio_features

DATASET_DIR = "storage/datasets"
MODEL_DIR = "storage/models"
os.makedirs(MODEL_DIR, exist_ok=True)

def preprocess_datasets(datasets_records):
    X = []
    y = []
    feature_names = None
    for dataset in datasets_records:
        file_path = os.path.join(DATASET_DIR, dataset.filename)
        if not os.path.exists(file_path): 
            continue
            
        try:
            if dataset.file_type == 'csv':
                df = pd.read_csv(file_path)
                # Assume first column is time, second is amplitude OR just use first column
                if 'amplitude' in df.columns:
                    signal = df['amplitude'].values
                else:
                    signal = df.iloc[:, -1].values
                sample_rate = 1000 # mock 1kHz
                features = extract_vibration_features(signal, sample_rate)
            else:
                signal, sample_rate = librosa.load(file_path, sr=None)
                features = extract_audio_features(signal, sample_rate)
                
            if feature_names is None:
                feature_names = list(features.keys())
                
            X.append(list(features.values()))
            y.append(dataset.label)
        except Exception as e:
            print(f"Error processing {dataset.filename}: {e}")
            
    return np.array(X), np.array(y)

def train_classification_model(X, y, model_type):
    if model_type == 'RandomForest':
        model = RandomForestClassifier(n_estimators=100)
    elif model_type == 'SVM':
        model = SVC(kernel='rbf', probability=True)
    else:
        raise ValueError(f"Unsupported model: {model_type}")
        
    # Standard splitting, if classes too small we just memorize
    if len(X) < 5:
        model.fit(X, y)
        acc = accuracy_score(y, model.predict(X))
    else:
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        model.fit(X_train, y_train)
        acc = accuracy_score(y_test, model.predict(X_test))
        
    return model, acc

def train_anomaly_model(X, y, model_type):
    # Only use normal data for training
    normal_indices = [i for i, label in enumerate(y) if label.lower() == 'normal']
    if not normal_indices:
        raise ValueError("No 'normal' data points available to train an anomaly detector.")
        
    X_normal = X[normal_indices]
    
    if model_type == 'IsolationForest':
        model = IsolationForest(contamination=0.1, random_state=42)
    elif model_type == 'OneClassSVM':
        model = OneClassSVM(kernel='rbf', nu=0.1)
    else:
        raise ValueError(f"Unsupported model: {model_type}")
        
    model.fit(X_normal)
    # Validate against everything (predict 1 for normal, -1 for anomaly)
    predictions = model.predict(X)
    true_labels = [1 if label.lower() == 'normal' else -1 for label in y]
    acc = accuracy_score(true_labels, predictions)
    
    return model, acc

def save_model(model, filename: str):
    path = os.path.join(MODEL_DIR, filename)
    joblib.dump(model, path)
    return path

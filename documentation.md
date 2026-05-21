# Motor Health Workstation ML Notes

## 0. Prerequisites To Run The Project

Install these first:

- `Node.js` 18 or newer
- `npm`
- `Python 3.10` or newer
- USB serial driver support for the ESP32-S3 board

Quick verification:

```bash
node -v
npm -v
python --version
```

On some Windows systems:

```bash
py -3 --version
```

Run the project from the repository root with:

```bash
npm install
npm run dev
```

The root bootstrap script creates the backend virtual environment and installs backend/frontend dependencies automatically.

For Windows, there is also a setup batch file:

```bat
setup_environment.bat
```

It:

- checks Node.js, npm, and Python
- creates `motor_health_backend/venv`
- upgrades backend `pip`
- installs backend libraries from `requirements.txt`
- installs root npm packages
- installs frontend npm packages

## 1. Is This Project Really Using ML?

The pipeline is:

1. Raw USB sensor data is collected from the ESP32.
2. The raw signal is split into windows.
3. Signal features are extracted from each window.
4. A `scikit-learn` model is trained on those features.
5. During live analysis or saved-dataset analysis, the same features are extracted again and passed into the trained model.

This flow is implemented in:

- `motor_health_backend/services/training_service.py`
- `motor_health_backend/services/feature_extraction_service.py`
- `motor_health_backend/services/prediction_service.py`

## 2. Algorithms Currently Implemented

The working ML algorithms in the current backend are:

- `RandomForestClassifier`
- `SVC` / SVM classifier
- `IsolationForest`
- `OneClassSVM`
- `RandomForestRegressor`
- `SVR`

These are defined in:

- `motor_health_backend/ml/classical_models.py`
- `motor_health_backend/ml/anomaly_models.py`

Pipeline routing is handled in:

- `motor_health_backend/ml/pipelines.py`

## 3. Which Task Uses Which Algorithm

### Fault Classification

- `RandomForestClassifier`
- `SVC`

### Anomaly Detection

- `IsolationForest`
- `OneClassSVM`

### Health Score Regression

- `RandomForestRegressor`
- `SVR`

## 4. How Training Works

During training:

1. `combined_raw.csv` is loaded from each selected dataset.
2. Vibration magnitude is computed from `ax`, `ay`, `az`.
3. The signal is split into windows.
4. Features such as RMS, peak, kurtosis, dominant frequency, spectral centroid, and band energies are extracted.
5. `train_test_split` is used for supervised tasks.
6. A `StandardScaler + model` pipeline is trained.
7. The trained model is saved as `.joblib`.

This is real ML. It is not only hardcoded condition matching.

## 5. What Is Not Fully ML Yet

These parts are still heuristic or rule-based:

- health score generation is partly heuristic
- severity bands are rule-based
- maintenance recommendation text is generated from rule mapping on top of the ML prediction

That logic is in:

- `motor_health_backend/services/prediction_service.py`
- `motor_health_backend/services/recommendation_service.py`

## 6. How To Start Using The Software

From the project root:

```bash
npm install
npm run dev
```

Then open:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`

Basic usage order:

1. Add a motor profile.
2. Select the motor.
3. Connect the ESP32 over USB.
4. Start streaming.
5. Verify live graphs and console.
6. Optionally run ambient audio calibration with the motor off.
7. Record datasets.
8. Train a model.
9. Run live analysis or saved-dataset analysis.

## 7. How To Collect Datasets

### Recommended collection flow

For each motor:

1. Keep the motor selected in the UI.
2. Run ambient audio calibration first if the environment is noisy.
3. Collect separate datasets for each operating condition.
4. Keep motor speed stable during each recording.
5. Record enough data for each label.

### Recommended condition categories

Normal / baseline:

- `Idle`
- `Half Speed`
- `Full Speed`

Fault / abnormal:

- `Loose Mount`
- `Shaft Misalignment`
- `Bearing Fault`
- `Rotor Imbalance`
- `Load Variation`
- `Unknown Anomaly`

### Recommended minimum dataset count

Minimum usable baseline:

- `Idle`: 2 to 3 datasets
- `Half Speed`: 2 to 3 datasets
- `Full Speed`: 2 to 3 datasets
- each fault type: at least 2 datasets

Better baseline:

- 5 or more datasets per label
- data recorded on different runs, not all in one uninterrupted session

### Recommended recording duration

For serious training:

- `3 to 5 minutes` per condition is a good starting point

For quick testing:

- `30 to 60 seconds` per condition can work, but model quality will be weaker

### Important configuration advice

- keep the same sampling setup across all datasets for one motor
- keep labels consistent
- avoid mixing totally different motors into one motor-specific model
- keep ambient noise similar, or calibrate it before recording
- record both normal and faulty behavior if using classification

## 8. Which Models Should Be Used

### Recommended first model

For most first experiments:

- Task: `Fault Classification`
- Model: `RandomForest`

Why:

- stable on small and medium tabular feature sets
- easier to train than SVM
- works well for baseline multiclass condition recognition

### If only normal data is available

Use:

- Task: `Anomaly Detection`
- Model: `IsolationForest`

Why:

- can learn normal behavior without needing many fault examples
- useful early in data collection

### If you want a health score output

Use:

- Task: `Health Score Regression`
- Model: `RandomForest`

Why:

- easier baseline than SVR
- more tolerant of nonlinear feature relationships

### Models not truly ready in current baseline

These names may exist in the project plan or UI history, but are not the stable path right now:

- `XGBoost`
- `LightGBM`
- `Autoencoder`
- `1D CNN`
- `LSTM`
- `GRU`

## 9. How Much Training Is Enough

There is no single number, but practical guidance is:

- less than `3 datasets per class`: only demo quality
- `5 to 10 datasets per class`: reasonable baseline
- `10+ datasets per class` across multiple runs: much better

What matters more than only duration:

- diversity of runs
- stable labels
- good fault reproduction
- low noise contamination
- enough data at each speed / condition

## 10. How To Make Output More Accurate and Clear

### Improve dataset quality

- collect more datasets per condition
- record multiple sessions on different days
- avoid mislabeled data
- make fault conditions physically consistent

### Improve signal quality

- perform ambient audio calibration before collection
- reduce unrelated environmental noise
- ensure the USB stream is stable
- use a consistent sampling rate

### Improve label quality

- do not mix `Loose Mount` and `Misalignment` under one label
- separate speed conditions clearly
- keep one dataset focused on one known condition

### Improve model quality

- start with `RandomForest`
- compare against `SVM` only after a baseline exists
- use `IsolationForest` when only normal data is available
- retrain after adding more representative datasets

### Improve prediction clarity

- train one model per motor
- analyze only conditions represented in training data
- use saved-dataset analysis to validate the model before trusting live output
- review recommendation title, action items, confidence, and severity together

### Best practical way to get better output

1. collect stronger normal baseline data
2. collect at least 2 to 5 datasets for each fault label
3. calibrate ambient sound
4. train `RandomForest` classification first
5. validate with saved datasets
6. only then rely on live monitoring decisions

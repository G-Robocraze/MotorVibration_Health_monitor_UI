# USB Motor Health Analysis Workstation - Full User Manual

This document explains the **current repository as it exists now**.

It covers:
- what the software does
- how to start it
- how to use it
- where important configuration values are stored
- what serial data format the ESP32 should send
- where datasets, models, and predictions are saved
- what parts are implemented now versus staged for later

This manual is written for both:
- operators using the workstation
- developers changing ports, paths, API URLs, or device settings

---

## 1. What This Project Is

This project is now a **USB-only Motor Health Analysis Workstation**.

The old WiFi/HTTP device-streaming workflow is no longer the intended architecture.

Current high-level flow:

```text
ESP32-S3 over USB Serial
  -> FastAPI backend
  -> raw live buffer
  -> live plots + FFT plots
  -> raw dataset recording
  -> feature extraction
  -> training
  -> prediction / health score / recommendation
  -> React workstation UI
```

The current stack is:
- backend: `FastAPI`
- database: `SQLite`
- frontend: `React + Vite`
- transport: `USB Serial`
- ML baseline: classical ML with extracted features

---

## 2. Current Repository Structure

Root folder:

```text
MotorVibration_Health_monitor_UI/
  package.json
  package-lock.json
  USERMANUAL.md
  scripts/
    bootstrap.mjs
    dev-runner.mjs

  motor_health_backend/
    app.py
    db.py
    models.py
    requirements.txt
    api/
    services/
    ml/
    storage/

  motor-health-dashboard/
    package.json
    src/
```

### Backend folders

```text
motor_health_backend/
  api/
    analysis_routes.py
    dataset_routes.py
    motor_routes.py
    prediction_routes.py
    training_routes.py
    usb_routes.py

  services/
    acquisition_service.py
    dataset_service.py
    feature_extraction_service.py
    fft_service.py
    model_registry_service.py
    prediction_service.py
    preprocessing_service.py
    recommendation_service.py
    training_service.py
    usb_serial_service.py

  ml/
    anomaly_models.py
    classical_models.py
    deep_models.py
    evaluation.py
    feature_schemas.py
    pipelines.py

  storage/
    datasets/
    models/
    predictions/
```

### Frontend folders

```text
motor-health-dashboard/src/
  App.jsx

  components/
    layout/
    motor/
    usb/
    graphs/
    dataset/
    training/
    prediction/

  services/
    api.js
    usbApi.js
    websocket.js

  state/
    liveDataStore.js
    motorStore.js
    trainingStore.js
    usbStore.js
```

---

## 3. One-Command Startup

The repository is now designed to run from the root with:

```bash
npm run dev
```

Windows users can prepare the full environment with:

```bat
setup_environment.bat
```

This command:
1. checks that the backend Python virtual environment exists
2. installs backend requirements if needed
3. checks frontend dependencies
4. starts the backend
5. starts the frontend

### Root startup files

Root `package.json`:
- [package.json](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/package.json)

Bootstrap script:
- [scripts/bootstrap.mjs](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/scripts/bootstrap.mjs)

Dev runner:
- [scripts/dev-runner.mjs](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/scripts/dev-runner.mjs)

Windows setup batch:
- [setup_environment.bat](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/setup_environment.bat)

### What opens where

By default:
- frontend: `http://localhost:5173`
- backend: `http://localhost:8000`

---

## 3A. Prerequisites Installation Guide

Install these prerequisites before trying to run:

- `Node.js` 18 or newer
- `npm` 9 or newer
- `Python` 3.10 or newer
- USB serial driver support for the ESP32-S3

### 3A.1 Windows setup

Recommended order:

1. Install `Node.js LTS`
   - download from the official Node.js site
   - keep `npm` enabled during install
2. Install `Python 3`
   - download from the official Python site
   - during install, enable `Add Python to PATH`
3. Connect the ESP32-S3 once by USB
   - let Windows detect the serial device
   - if the board does not appear as a COM port, install the required USB/UART driver for that ESP32 board variant
4. Open a new terminal and verify:

```bash
node -v
npm -v
python --version
```

On some Windows machines, Python may be available as:

```bash
py -3 --version
```

After Node.js and Python are installed, you can run:

```bat
setup_environment.bat
```

This batch file:
- checks Node.js, npm, and Python
- creates `motor_health_backend/venv` if needed
- upgrades backend `pip`
- installs backend Python libraries
- installs root npm packages
- installs frontend npm packages

### 3A.2 Linux setup

Install:

- `node`
- `npm`
- `python3`
- `python3-venv`
- `python3-pip`

Verify:

```bash
node -v
npm -v
python3 --version
```

If serial access fails on Linux, add your user to the serial device group such as `dialout`, then log out and back in.

### 3A.3 macOS setup

Install:

- `Node.js`
- `Python 3`

Verify:

```bash
node -v
npm -v
python3 --version
```

### 3A.4 Python packages used by the backend

These are installed automatically by the bootstrap script from:

- [motor_health_backend/requirements.txt](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/requirements.txt)

Current backend packages include:

- `fastapi`
- `uvicorn`
- `websockets`
- `numpy`
- `scipy`
- `scikit-learn`
- `sqlalchemy`
- `pydantic`
- `pandas`
- `pyserial`
- `joblib`

### 3A.5 What the bootstrap script does

The root bootstrap script:

- finds a Python 3 launcher
- creates `motor_health_backend/venv`
- installs backend dependencies
- installs frontend dependencies if needed

Bootstrap file:

- [scripts/bootstrap.mjs](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/scripts/bootstrap.mjs)

### 3A.6 Quick prerequisite check

Before running the app, these commands should work:

```bash
node -v
npm -v
python --version
```

If `python` does not work, try:

```bash
py -3 --version
```

---

## 4. Where To Change Important Variables

This project currently does **not** use a `.env` file.

Configuration is stored directly in code files.

If you want to change something, use the file locations below.

### 4.1 Backend host and port

File:
- [scripts/dev-runner.mjs](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/scripts/dev-runner.mjs)

Current backend start command:

```js
['-m', 'uvicorn', 'app:app', '--reload', '--host', '0.0.0.0', '--port', '8000']
```

Change:
- `--host`
- `--port`

### 4.2 Frontend host and port

File:
- [scripts/dev-runner.mjs](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/scripts/dev-runner.mjs)

Current frontend command:

```js
['run', 'dev', '--', '--host', '0.0.0.0', '--port', '5173']
```

Change:
- `--host`
- `--port`

### 4.3 Frontend API base URL

File:
- [motor-health-dashboard/src/services/api.js](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/services/api.js)

Current value:

```js
baseURL: 'http://localhost:8000/api'
```

Change this if:
- backend port changes
- backend host changes
- frontend is used from another machine

### 4.4 Frontend WebSocket live URL

File:
- [motor-health-dashboard/src/services/websocket.js](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/services/websocket.js)

Current value:

```js
new WebSocket(`${protocol}://localhost:8000/api/usb/ws/live/${motorId}`)
```

Change this if:
- backend host changes
- backend port changes
- WebSocket path changes

### 4.5 Default serial baud rate in UI

File:
- [motor-health-dashboard/src/state/usbStore.js](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/state/usbStore.js)

Current value:

```js
baudRate: 115200
```

Change this if your ESP32 firmware uses a different baud rate.

### 4.6 Database file location

File:
- [motor_health_backend/db.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/db.py)

Current values:

```python
DATABASE_URL = "sqlite:///./storage/motor_health.db"
STORAGE_DIR = "storage"
SQLITE_DB_PATH = os.path.join(STORAGE_DIR, "motor_health.db")
```

Change these if you want:
- a different database name
- a different storage folder
- a different SQLite path

### 4.7 Dataset, model, and prediction storage folders

File:
- [motor_health_backend/db.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/db.py)

Current values:

```python
DATASET_STORAGE_DIR = os.path.join(STORAGE_DIR, "datasets")
MODEL_STORAGE_DIR = os.path.join(STORAGE_DIR, "models")
PREDICTION_STORAGE_DIR = os.path.join(STORAGE_DIR, "predictions")
```

### 4.8 Default feature schema

File:
- [motor_health_backend/db.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/db.py)

The default feature schema version inserted into the database is `v1`.

Feature schema version constant:
- [motor_health_backend/ml/feature_schemas.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/ml/feature_schemas.py)

### 4.9 Supported frontend training task labels and model labels

File:
- [motor-health-dashboard/src/state/trainingStore.js](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/state/trainingStore.js)

This file controls what appears in the UI training dropdowns.

### 4.10 Current backend dependency list

File:
- [motor_health_backend/requirements.txt](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/requirements.txt)

This is where backend packages are added or removed.

---

## 5. How To Start The Project

From the **root folder**:

```bash
npm install
npm run dev
```

Notes:
- `npm install` at root triggers `postinstall`
- `postinstall` runs `scripts/bootstrap.mjs`
- backend dependencies are installed into `motor_health_backend/venv`
- frontend dependencies are installed in `motor-health-dashboard/node_modules`

### If Python is missing

The bootstrap script expects:
- Windows: `py -3` or `python`
- Linux/macOS: `python3` or `python`

If Python is not installed, bootstrap will fail.

### If frontend dependencies are broken

Run:

```bash
cd motor-health-dashboard
npm install
```

### If backend dependencies are broken

Run:

```bash
cd motor_health_backend
venv\Scripts\python -m pip install -r requirements.txt
```

On Linux/macOS:

```bash
cd motor_health_backend
venv/bin/python -m pip install -r requirements.txt
```

---

## 6. Current UI Structure

The UI is one single industrial workstation screen.

### Left Panel - Motor Library

You can:
- add motor
- edit motor
- delete motor
- select active motor

Each motor card shows:
- motor name
- motor type
- voltage
- rated RPM
- latest health score
- latest prediction
- dataset count
- model status

### Center Panel - Live Monitoring and Result

It shows:
- USB connection status
- serial console
- vibration raw graph
- microphone raw graph
- vibration FFT graph
- audio FFT graph
- latest analysis result

### Right Panel - Controls

It shows:
- USB controls
- dataset collection
- run analysis
- dataset list
- training controls
- operator notes

---

## 7. Current Backend API

### 7.1 Motor APIs

File:
- [motor_health_backend/api/motor_routes.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/api/motor_routes.py)

Endpoints:
- `GET /api/motors`
- `POST /api/motors`
- `PUT /api/motors/{motor_id}`
- `DELETE /api/motors/{motor_id}`
- `POST /api/motors/{motor_id}/select`

### 7.2 USB APIs

File:
- [motor_health_backend/api/usb_routes.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/api/usb_routes.py)

Endpoints:
- `GET /api/usb/ports`
- `GET /api/usb/status`
- `POST /api/usb/connect`
- `POST /api/usb/disconnect`
- `POST /api/usb/command`
- `WS /api/usb/ws/live/{motor_id}`

### 7.3 Dataset APIs

File:
- [motor_health_backend/api/dataset_routes.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/api/dataset_routes.py)

Endpoints:
- `GET /api/datasets`
- `POST /api/datasets/collection/start`
- `POST /api/datasets/collection/pause`
- `POST /api/datasets/collection/resume`
- `POST /api/datasets/collection/stop`
- `POST /api/datasets/collection/discard`
- `DELETE /api/datasets/{dataset_id}`

### 7.4 Training APIs

File:
- [motor_health_backend/api/training_routes.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/api/training_routes.py)

Endpoints:
- `POST /api/training/jobs`
- `GET /api/training/jobs`
- `DELETE /api/training/jobs/{model_id}`

### 7.5 Prediction APIs

File:
- [motor_health_backend/api/prediction_routes.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/api/prediction_routes.py)

Endpoints:
- `POST /api/predictions/run-analysis`
- `GET /api/predictions/latest`
- `GET /api/predictions/history`

### 7.6 Analysis APIs

File:
- [motor_health_backend/api/analysis_routes.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/api/analysis_routes.py)

Endpoints:
- `GET /api/analysis/live-window`

---

## 8. ESP32 USB Data Format Expected By The Backend

Current USB parsing logic is in:
- [motor_health_backend/services/usb_serial_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/usb_serial_service.py)

The backend currently understands **four categories** of serial lines:

### 8.1 Diagnostic lines

Lines starting with:

```text
[
```

Example:

```text
[BOOT] setup start
```

These are logged into the serial console as diagnostics.

### 8.2 Response lines

Lines starting with:

```text
R,
```

Example:

```text
R,OK,REBOOTING
```

These are logged into the serial console as responses.

### 8.3 Status JSON

Example:

```json
{"wifi_connected":false,"transport_mode":"usb_serial","imu_ok":true,"mic_ok":true,"firmware_version":"2.0.0"}
```

These are used to update device status.

### 8.4 Raw CSV packet lines

Expected format:

```text
RAW,SEQ,TIMESTAMP,AX,AY,AZ,GX,GY,GZ,MIC
```

Example:

```text
RAW,1234,1710000000000,0.012,-0.032,1.001,0.10,0.20,0.00,14521
```

Field meaning:
- `RAW` = packet type
- `SEQ` = sequence number
- `TIMESTAMP` = microcontroller timestamp
- `AX`, `AY`, `AZ` = accelerometer axis values
- `GX`, `GY`, `GZ` = gyroscope axis values
- `MIC` = microphone sample value

Important:
- if timestamp is sent in seconds, backend may normalize to milliseconds
- sequence IDs are used to estimate dropped packets

### 8.5 Feature JSON lines

Example:

```json
{"motor_id":1,"timestamp":1710000000000,"vib_rms":0.1,"vib_peak":0.2,"vib_energy":1.3,"snd_rms":0.01,"snd_peak":0.02,"snd_energy":0.3}
```

These are currently logged into the console as feature data, but the main workstation pipeline is raw-signal-first.

---

## 9. How To Use The Software - Full Workflow

### Step 1 - Start the application

From repo root:

```bash
npm run dev
```

Wait until you see:
- frontend ready on `5173`
- backend ready on `8000`

### Step 2 - Open the frontend

Open:

```text
http://localhost:5173
```

### Step 3 - Add a motor

In the left panel:
1. click `+`
2. enter:
   - motor name
   - motor type
   - voltage
   - rated RPM
   - description
3. click save

Example:
- Name: `DC Motor Test Bench 1`
- Type: `DC 12V Motor`
- Voltage: `12V`
- Rated RPM: `3000`
- Description: `Bench motor with manual speed knob`

### Step 4 - Select the motor

Click the motor card.

This makes that motor the active scope for:
- USB stream
- dataset recording
- training
- prediction
- history

### Step 5 - Scan COM ports

Use the right panel USB section:
1. click refresh/scan
2. select the COM port
3. confirm baud rate

Default baud in UI:
- `115200`

If your ESP32 uses another baud rate, change it before connecting.

### Step 6 - Connect USB

Click `Connect`.

If successful:
- center panel status will update
- serial console will start showing lines
- live raw graphs will update once raw data arrives

If it fails:
- check COM port
- check cable
- check that another program is not already using the port
- check the baud rate

### Step 7 - Request device status

Click `Request Status`.

This is useful to confirm:
- firmware version
- IMU status
- microphone status
- transport mode

### Step 8 - Start streaming

Use one or more commands:
- `Start IMU`
- `Start Microphone`
- `Start Combined Raw`

Recommended for workstation use:
- `Start Combined Raw`

### Step 9 - Observe live signals

Check center panel:
- raw vibration graph
- raw microphone graph
- vibration FFT
- audio FFT
- serial console

This confirms that acquisition is working before recording datasets.

### Step 10 - Record a dataset

Use the dataset collection section.

Fields:
- condition label
- speed label
- duration

Recommended process:
1. select active motor
2. choose condition
3. choose speed
4. set duration
5. physically adjust the speed knob
6. wait until speed is stable
7. click `Start Collection`

Example Normal collection:
- Condition: `Idle`
- Speed: `Idle`
- Duration: `300`

Example Fault collection:
- Condition: `Loose Mount`
- Speed: `Half Speed`
- Duration: `300`

You can:
- pause
- resume
- stop and save
- discard

### Step 11 - Train a model

Use the training section.

Current workflow:
1. ensure you have datasets for the selected motor
2. select one or more dataset checkboxes
3. choose task type
4. choose model type
5. click `Train Model`

Recommended first baseline:
- task type: `Fault Classification`
- model type: `RandomForest`

If you only have normal data:
- task type: `Anomaly Detection`
- model type: `IsolationForest`

### Step 12 - Run manual analysis

Use `Run Analysis`.

Current flow:
1. enter sample limit
2. click `Run Analysis`

What backend does:
1. takes the latest buffered raw data window
2. preprocesses it
3. extracts features
4. loads latest ready model for that motor
5. predicts condition
6. estimates health score
7. assigns severity
8. generates recommendation
9. stores prediction result

### Step 13 - Review result

The result panel shows:
- predicted condition
- confidence
- anomaly score
- health score
- severity
- maintenance recommendation
- explanation

---

## 10. Current Dataset Storage On Disk

Datasets are written under:

```text
motor_health_backend/storage/datasets/
```

Per motor:

```text
motor_<id>/
```

Per recording:

```text
dataset_<timestamp>_<condition>/
```

Current files created:
- `metadata.json`
- `raw_imu.csv`
- `raw_audio.csv`
- `combined_raw.csv`

When training runs, the current baseline also writes:
- `features.csv`

Current metadata includes:
- motor id
- motor name
- condition label
- speed label
- duration
- sampling rate
- start time
- end time
- packet count
- dropped packet count

---

## 11. Current Model Storage On Disk

Models are stored under:

```text
motor_health_backend/storage/models/
  motor_<id>/
```

Current artifacts may include:
- `<model_name>.joblib`
- `<model_name>_scaler.joblib`
- `<model_name>_metrics.json`

Model save/load logic:
- [motor_health_backend/services/model_registry_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/model_registry_service.py)

---

## 12. Current Prediction Storage On Disk

Predictions are stored under:

```text
motor_health_backend/storage/predictions/
  motor_<id>/
```

Each prediction is also stored in the database.

---

## 13. Current Database Tables

The current schema includes:

### Motor
- `id`
- `name`
- `motor_type`
- `voltage`
- `rated_rpm`
- `description`
- `created_at`

### Dataset
- `id`
- `motor_id`
- `condition_label`
- `speed_label`
- `duration_sec`
- `sampling_rate`
- `dataset_path`
- `raw_file_path`
- `feature_file_path`
- `created_at`

### ModelVersion
- `id`
- `motor_id`
- `model_name`
- `model_type`
- `task_type`
- `feature_schema_version`
- `model_path`
- `scaler_path`
- `metrics_json`
- `status`
- `created_at`

### PredictionResult
- `id`
- `motor_id`
- `model_id`
- `timestamp`
- `predicted_condition`
- `confidence`
- `anomaly_score`
- `severity`
- `health_score`
- `recommendation`
- `explanation`
- `created_at`

### USBSession
- `id`
- `port`
- `baud_rate`
- `started_at`
- `ended_at`
- `packets_received`
- `packets_dropped`
- `status`

### FeatureSchema
- `id`
- `version`
- `feature_names`
- `description`
- `created_at`

---

## 14. Current Feature Extraction Baseline

The current feature extraction logic is in:
- [motor_health_backend/services/feature_extraction_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/feature_extraction_service.py)

### Vibration time-domain features
- mean
- RMS
- peak
- peak-to-peak
- variance
- standard deviation
- skewness
- kurtosis
- crest factor
- impulse factor
- shape factor
- clearance factor
- zero crossing rate
- energy

### Audio time-domain features
- mean
- RMS
- peak
- variance
- zero crossing rate
- energy
- short-time energy
- crest factor

### Frequency-domain features
- dominant frequency
- spectral centroid
- spectral bandwidth
- spectral rolloff
- spectral entropy
- low-band energy
- mid-band energy
- high-band energy
- broadband energy

### Trend context currently included
- vibration RMS trend
- vibration energy trend
- audio energy trend

FFT logic:
- [motor_health_backend/services/fft_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/fft_service.py)

---

## 15. Current Training Implementation

Training service:
- [motor_health_backend/services/training_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/training_service.py)

Current model builders:
- [motor_health_backend/ml/classical_models.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/ml/classical_models.py)
- [motor_health_backend/ml/anomaly_models.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/ml/anomaly_models.py)
- [motor_health_backend/ml/pipelines.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/ml/pipelines.py)

Current practical supported baseline:
- `RandomForest`
- `SVM`
- `IsolationForest`
- `OneClassSVM`

Scaffolded but not production-ready yet:
- `XGBoost`
- `LightGBM`
- `Autoencoder`
- `1D CNN`
- `LSTM`
- `GRU`

Important:
- some future model names may still appear in the UI
- but the baseline backend path is still classical-ML-first

---

## 16. Current Prediction Implementation

Prediction service:
- [motor_health_backend/services/prediction_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/prediction_service.py)

Recommendation service:
- [motor_health_backend/services/recommendation_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/recommendation_service.py)

Current result fields:
- predicted condition
- confidence
- anomaly score
- severity
- health score
- recommendation
- explanation

Current health score is still heuristic. It is good enough for baseline workflow demonstration, but not yet a fully calibrated predictive maintenance score.

---

## 17. Deletion Behavior

### Delete dataset

Deletes:
- dataset database row
- dataset folder on disk

### Delete model

Deletes:
- model database row
- saved model file
- saved scaler file

### Delete motor

Deletes:
- motor row
- related datasets
- related models
- related predictions
- related saved dataset folders
- related saved model files

---

## 18. Troubleshooting Guide

### 18.1 Frontend opens but no data appears

Check:
1. backend is running on `8000`
2. WebSocket dependency is installed in backend venv
3. ESP32 is actually sending supported USB data
4. correct COM port is selected
5. correct baud rate is selected
6. active motor is selected

### 18.2 USB connect fails

Check:
1. COM port is correct
2. port is not already opened by another app
3. cable supports data, not power-only
4. ESP32 is powered and enumerated by Windows

### 18.3 WebSocket warning appears in backend

Fix by ensuring backend venv has:

```bash
pip install websockets
```

This is already included in:
- [motor_health_backend/requirements.txt](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/requirements.txt)

### 18.4 Database errors after schema change

The backend has a compatibility migration in:
- [motor_health_backend/db.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/db.py)

If you still want a completely clean database, stop the backend and remove:

```text
motor_health_backend/storage/motor_health.db
```

Then restart the app.

Warning:
- this deletes all saved motors, datasets, models, and predictions

### 18.5 Training fails

Check:
1. at least one dataset exists for that motor
2. dataset folders still exist on disk
3. recorded raw CSV files are not empty
4. selected model type is actually supported in the current backend baseline

### 18.6 Graphs update slowly

This can happen if:
- USB debug mode is extremely verbose
- COM port is noisy
- frontend is rendering too much console traffic

The current system already decimates graph display data, but raw storage still keeps full available data.

---

## 19. Current Limitations

The current repo is the **USB-first restructure baseline**, not the final Level 4 predictive maintenance system yet.

Current limitations:
- no binary framed packet parser yet
- no spectrogram component yet
- no wavelet features yet
- no long-term trend/degradation model yet
- no true async training job queue yet
- no production deep-learning pipeline yet
- some UI model types are future placeholders
- raw sequence model training is not yet implemented

---

## 20. Recommended First Real Usage Pattern

For best results:

1. create one motor profile
2. connect ESP32 over USB
3. verify raw stream in console and graphs
4. collect at least:
   - Idle normal
   - Half speed normal
   - Full speed normal
   - one or two fault conditions
5. train a `RandomForest` classification model
6. run manual analysis
7. compare prediction output to real motor condition

This is the best current baseline workflow for validating the system.

---

## 21. Most Important Current Files

If you only want the key files, use these:

### Startup
- [package.json](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/package.json)
- [scripts/bootstrap.mjs](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/scripts/bootstrap.mjs)
- [scripts/dev-runner.mjs](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/scripts/dev-runner.mjs)

### Backend
- [motor_health_backend/app.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/app.py)
- [motor_health_backend/db.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/db.py)
- [motor_health_backend/models.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/models.py)
- [motor_health_backend/api/usb_routes.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/api/usb_routes.py)
- [motor_health_backend/services/usb_serial_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/usb_serial_service.py)

### Frontend
- [motor-health-dashboard/src/App.jsx](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/App.jsx)
- [motor-health-dashboard/src/services/api.js](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/services/api.js)
- [motor-health-dashboard/src/services/websocket.js](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/services/websocket.js)
- [motor-health-dashboard/src/state/usbStore.js](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor-health-dashboard/src/state/usbStore.js)

---

## 22. Final Note

This manual matches the repository **after the USB-first restructure**.

If the next phase adds:
- binary serial frames
- spectrogram UI
- advanced trend analysis
- sequence learning
- better calibrated health scoring
- environment-variable based config

then this file should be updated again.

---

## 23. Completed Features Summary

The following items are **implemented and working in the current software baseline**:

### 23.1 USB acquisition and device interaction
- USB-only ESP32 communication
- COM port scan, connect, disconnect
- command send for `START`, `STOP`, `STATUS`, `RESET_SEQ`, and `RATE` commands
- CSV stream parsing for IMU + microphone packets
- live device status display
- packet-rate and dropped-packet tracking
- WebSocket live snapshot feed to frontend

### 23.2 Live monitoring
- real-time vibration plot
- real-time microphone plot
- vibration FFT plot
- audio FFT plot
- live serial/data console
- motor-scoped live monitoring workflow

### 23.3 Dataset workflow
- motor-scoped dataset collection
- timer-based collection with countdown
- pause, resume, stop, discard
- raw dataset storage to disk
- dataset listing and deletion
- saved dataset analysis through trained models

### 23.4 Ambient audio calibration
- ambient/environment sound calibration capture
- per-motor saved calibration profile
- audio baseline suppression during:
  - feature extraction
  - model training
  - live analysis
  - saved dataset analysis

### 23.5 Model training
- motor-scoped training only
- dataset selection before training
- supported baseline tasks:
  - Fault Classification
  - Anomaly Detection
  - Health Score Regression
- supported baseline algorithms:
  - RandomForest
  - SVM
  - IsolationForest
  - OneClassSVM
- extracted feature generation and `features.csv` creation
- model save, load, and delete

### 23.6 Prediction and health evaluation
- live analysis from buffered USB data
- historical analysis from saved datasets
- predicted condition output
- confidence output
- anomaly score output
- severity output
- health score output
- human-readable maintenance recommendation
- explanation text saved with prediction result

### 23.7 Data and lifecycle management
- SQLite database integration
- motor add, edit, delete
- cascading deletion of related datasets, models, predictions, and calibration files
- root `npm run dev` startup flow
- single-window operator-style UI

---

## IV. Proposed Methodology

The software follows a **motor-specific predictive maintenance methodology** based on raw USB sensor acquisition, feature extraction, machine learning, and interpretable maintenance guidance.

### IV.1 Method flow

1. Create a motor profile.
2. Connect the ESP32 through USB serial.
3. Optionally record ambient audio calibration with the motor off.
4. Acquire raw IMU and microphone data while the motor is running in known conditions.
5. Store labeled datasets for each condition.
6. Segment raw data into windows.
7. Extract vibration and audio features from each window.
8. Train a motor-specific ML model.
9. Run live or saved-dataset analysis.
10. Convert prediction output into:
   - health score
   - severity
   - maintenance recommendation
   - explanation

### IV.2 Maintenance suggestion methodology

The current baseline already generates recommendations from prediction outputs and extracted features. The intended extended feature is to make this guidance more explicit during live health monitoring.

Examples of target operator guidance:
- `Loose Mount` -> `Tighten the mounting bolts and inspect frame rigidity.`
- `Shaft Misalignment` -> `Check shaft alignment and coupling geometry before continued operation.`
- `Bearing Fault` -> `Inspect bearing condition and add oil or grease if lubrication is low, then schedule bearing service.`
- `Rotor Imbalance` -> `Check balance, coupling symmetry, and rotating mass distribution.`

This recommendation layer should remain tied to the ML output rather than being a standalone rule engine, so the UI advice corresponds to actual detected condition patterns.

---

## V. System Architecture / Framework

The current framework is a **USB-based full-stack workstation** with three major layers.

### V.1 Hardware layer
- ESP32-S3
- MPU6050 IMU
- INMP441 microphone
- USB Serial transport

### V.2 Backend layer
- `FastAPI` application in [motor_health_backend/app.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/app.py)
- `SQLite` storage in [motor_health_backend/db.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/db.py)
- database models in [motor_health_backend/models.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/models.py)
- service modules for:
  - USB ingestion
  - acquisition buffering
  - audio calibration
  - preprocessing
  - FFT
  - feature extraction
  - training
  - prediction
  - recommendation generation

### V.3 Frontend layer
- React + Vite operator workstation
- left panel: motor library
- center panel: live monitoring, analysis, datasets, training
- right panel: USB controls, calibration, collection, notes

### V.4 Data flow

```text
ESP32 USB Serial
  -> usb_serial_service
  -> acquisition_service buffer
  -> frontend live plots / console
  -> dataset recorder
  -> feature extraction
  -> model training / prediction
  -> health score + recommendation
```

---

## VI. Algorithms / Mathematical Model

### VI.1 Signal windowing

Raw signals are segmented into windows before training and analysis. Each window becomes one feature vector.

### VI.2 Vibration signal representation

Current training and prediction use vibration magnitude:

```text
vibration = sqrt(ax^2 + ay^2 + az^2)
```

This converts 3-axis accelerometer readings into a single vibration signal for the baseline classical ML pipeline.

### VI.3 Time-domain features

Implemented time-domain features include:
- mean
- RMS
- peak
- peak-to-peak
- variance
- standard deviation
- skewness
- kurtosis
- crest factor
- impulse factor
- shape factor
- clearance factor
- zero crossing rate
- energy
- short-time energy

These are extracted for both vibration and audio where applicable.

### VI.4 Frequency-domain features

FFT-based features currently include:
- dominant frequency
- spectral centroid
- spectral bandwidth
- spectral rolloff
- spectral entropy
- low-band energy
- mid-band energy
- high-band energy
- broadband energy
- audio spectral flatness
- audio spectral flux

### VI.5 Ambient-noise suppression model

The current audio calibration baseline uses:
- ambient mean subtraction
- ambient noise-floor gating

Conceptually:

```text
audio_clean = audio_raw - ambient_mean
if |audio_clean| < noise_floor:
    audio_clean = 0
```

This is a simple but practical baseline to reduce false influence from environmental sound.

### VI.6 ML model behavior

Implemented model families:
- supervised classification:
  - RandomForest
  - SVM
- anomaly detection:
  - IsolationForest
  - OneClassSVM
- regression:
  - RandomForest regressor or SVR for health score regression

### VI.7 Health score and severity

Current health score generation is heuristic and tied to predicted outcome confidence. Severity is derived from health score bands:
- `90-100` -> Low urgency
- `70-89` -> Medium urgency
- `50-69` -> High urgency
- `0-49` -> Critical urgency

### VI.8 Recommendation logic

The current recommendation layer maps detected conditions to operator actions. Existing examples:
- imbalance -> inspect coupling balance and rotor alignment
- loose condition -> re-tighten mounting and check rigidity
- misalignment / shaft issue -> inspect shaft alignment and coupling geometry
- bearing issue -> inspect housing, lubrication, and wear

Planned extension:
- include more explicit output wording such as `tighten mounting`, `shaft misalignment detected`, `add oil or grease`, and `schedule bearing replacement`.

---

## VII. Experimental Setup

### VII.1 Hardware setup
- ESP32-S3 connected to laptop over USB
- MPU6050 for vibration sensing
- INMP441 for acoustic sensing
- manually controlled motor speed using external knob

### VII.2 Software setup
- backend started with FastAPI
- frontend started with Vite
- single command startup using:

```bash
npm run dev
```

### VII.3 Operating conditions used

The current software supports collecting and training on labeled conditions such as:
- Idle
- Half Speed
- Full Speed
- Loose Mount
- Shaft Misalignment
- Uneven Shaft
- Bearing Fault
- Rotor Imbalance
- Load Variation
- Unknown Anomaly

### VII.4 Data collection setup

For each experiment:
1. select the motor
2. optionally calibrate ambient sound
3. choose condition label
4. choose speed label
5. choose collection duration
6. record raw IMU and microphone data

### VII.5 Baseline test data already created

The repository also includes dummy raw datasets for a `12V DC Motor` with:
- Idle
- Half Speed
- Full Speed
- Loose Shaft

Each of those datasets contains at least 2000 entries.

---

## VIII. Implementation

### VIII.1 Backend implementation

Implemented backend modules:
- `api/usb_routes.py` for USB control and live WebSocket feed
- `api/dataset_routes.py` for collection and dataset management
- `api/training_routes.py` for model training and deletion
- `api/prediction_routes.py` for live and saved-dataset analysis
- `api/analysis_routes.py` for live window view and audio calibration control

Implemented backend services:
- `usb_serial_service.py`
- `acquisition_service.py`
- `dataset_service.py`
- `audio_calibration_service.py`
- `feature_extraction_service.py`
- `fft_service.py`
- `training_service.py`
- `prediction_service.py`
- `recommendation_service.py`

### VIII.2 Frontend implementation

Implemented frontend modules:
- USB connection panel
- live device status panel
- serial console
- vibration and audio graphs
- FFT plots
- prediction result panel
- dataset collection wizard
- dataset inventory
- model training panel
- center-workflow UI layout

### VIII.3 Recommendation feature implementation state

Current state:
- implemented recommendation generation exists in [recommendation_service.py](/c:/Users/Dell/OneDrive%20-%20Swapp%20Design%20Private%20Limited/Documents/Govind/Govind_personal/MotorVibration_Health_monitor_UI/motor_health_backend/services/recommendation_service.py)
- recommendations are shown after live or saved-dataset analysis
- explanations are saved with each prediction result

Recommended next extension:
- make maintenance actions more explicit and operator-oriented, for example:
  - `Tighten the mounting bolts`
  - `Shaft misalignment likely`
  - `Add oil or grease / inspect lubrication`
  - `Bearing replacement recommended`
- allow these suggestions to be displayed more prominently during live health monitoring

---

## IX. Results and Discussion

### IX.1 What is working now

The current software successfully demonstrates:
- USB-based raw sensor acquisition
- live signal visualization
- timer-based dataset collection
- ambient-noise calibration
- feature extraction from raw data
- per-motor training
- live analysis
- saved-dataset analysis
- health score and maintenance recommendation generation

### IX.2 Current strengths

- clear USB-first acquisition architecture
- motor-scoped workflow
- single-window operator UI
- raw-data-first dataset design instead of only storing summary features
- baseline maintenance recommendation capability already present

### IX.3 Current discussion points

- the recommendation system is currently condition-to-action mapped and not yet deeply feature-attribution-aware
- health score is still heuristic and should later be learned or calibrated more rigorously
- deep models and long-term degradation forecasting are not yet part of the working baseline
- ambient audio calibration is practical and helpful, but still a simple suppression model rather than a full adaptive denoising system

### IX.4 Practical conclusion

In its current state, the software is a working **USB Motor Health Analysis Workstation baseline** with live monitoring, dataset recording, training, prediction, and initial maintenance guidance.

The next meaningful improvement is not basic connectivity or CRUD work anymore. The next step is to improve the **quality of predictive outputs**, especially:
- better health score calibration
- stronger live-condition classification
- more explicit maintenance-action guidance
- richer recommendation outputs such as:
  - tighten mounting
  - inspect shaft misalignment
  - add grease or lubrication
  - inspect bearings
  - rebalance rotating assembly

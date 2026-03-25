@echo off
echo ========================================================
echo   Predictive Maintenance for Small Motors - Setup Script
echo ========================================================
echo.

echo [1/3] Setting up Python Backend Virtual Environment...
cd "motor_health_backend"
python -m venv venv
call venv\Scripts\activate.bat
pip install -r requirements.txt
echo Generating demo sample datasets...
cd utils
python sim_data.py
cd ..
cd ..
echo Frontend and Backend dependencies check completed!
echo.

echo [2/3] Setting up React Frontend...
cd "motor-health-dashboard"
call npm install
cd ..
echo Frontend dependencies updated!
echo.

echo [3/3] Starting Servers...
echo Starting Backend API on port 8000 in background...
start cmd /k "cd motor_health_backend && title FastAPI Backend && call venv\Scripts\activate.bat && uvicorn app:app --reload --port 8000"

echo Starting Frontend Dev Server...
start cmd /k "cd motor-health-dashboard && title React Dashboard && npm run dev"

echo Done! The UI should automatically open at http://localhost:5173 
echo Keep the command prompt windows open to let the servers run.
pause

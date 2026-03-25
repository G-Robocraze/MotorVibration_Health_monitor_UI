#!/bin/bash
echo "========================================================"
echo "  Predictive Maintenance for Small Motors - Setup Script"
echo "========================================================"
echo ""

echo "[1/3] Setting up Python Backend Virtual Environment..."
cd motor_health_backend || exit
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
echo "Generating demo sample datasets..."
cd utils || exit
python3 sim_data.py
cd ../..
echo "Backend dependencies installed!"
echo ""

echo "[2/3] Setting up React Frontend..."
cd motor-health-dashboard || exit
npm install
cd ..
echo "Frontend dependencies installed!"
echo ""

echo "[3/3] Starting Servers..."
echo "Starting Backend API on port 8000..."
cd motor_health_backend || exit
source venv/bin/activate
uvicorn app:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

echo "Starting Frontend Dev Server..."
cd motor-health-dashboard || exit
npm run dev &
FRONTEND_PID=$!

echo "Both servers are running in the background."
echo "Access the dashboard at: http://localhost:5173"
echo "Press [CTRL+C] to stop both servers."

# Wait indefinitely and trap ctrl-c to kill both processes
trap "kill $BACKEND_PID $FRONTEND_PID; exit" EXIT
wait

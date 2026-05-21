@echo off
setlocal EnableExtensions EnableDelayedExpansion

cd /d "%~dp0"

echo ==================================================
echo Motor Health USB Workstation Environment Setup
echo ==================================================
echo.

set "PYTHON_CMD="

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not available in PATH.
  echo Install Node.js LTS first.
  echo Suggested command on Windows:
  echo   winget install OpenJS.NodeJS.LTS
  echo.
  goto :fail
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm is not installed or not available in PATH.
  echo Reinstall Node.js LTS with npm enabled.
  echo.
  goto :fail
)

py -3 --version >nul 2>nul
if not errorlevel 1 (
  set "PYTHON_CMD=py -3"
)

if not defined PYTHON_CMD (
  python --version >nul 2>nul
  if not errorlevel 1 (
    set "PYTHON_CMD=python"
  )
)

if not defined PYTHON_CMD (
  echo [ERROR] Python 3 is not installed or not available in PATH.
  echo Install Python 3.10 or newer first.
  echo Suggested command on Windows:
  echo   winget install Python.Python.3.11
  echo Make sure Python is added to PATH.
  echo.
  goto :fail
)

echo [OK] Node.js detected.
node --version
echo [OK] npm detected.
npm --version
echo [OK] Python detected.
%PYTHON_CMD% --version
echo.

if not exist "motor_health_backend\venv\Scripts\python.exe" (
  echo [STEP] Creating backend virtual environment...
  pushd "motor_health_backend"
  %PYTHON_CMD% -m venv venv
  if errorlevel 1 (
    popd
    echo [ERROR] Failed to create backend virtual environment.
    goto :fail
  )
  popd
) else (
  echo [STEP] Backend virtual environment already exists.
)

echo [STEP] Upgrading backend pip...
call "motor_health_backend\venv\Scripts\python.exe" -m pip install --upgrade pip
if errorlevel 1 (
  echo [ERROR] Failed to upgrade pip.
  goto :fail
)

echo [STEP] Installing backend Python packages...
pushd "motor_health_backend"
call "venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 (
  popd
  echo [ERROR] Failed to install backend requirements.
  goto :fail
)
popd

echo [STEP] Installing root npm packages...
call npm install
if errorlevel 1 (
  echo [ERROR] Failed to install root npm packages.
  goto :fail
)

echo [STEP] Installing frontend npm packages...
pushd "motor-health-dashboard"
call npm install
if errorlevel 1 (
  popd
  echo [ERROR] Failed to install frontend npm packages.
  goto :fail
)
popd

echo.
echo ==================================================
echo Setup complete.
echo.
echo Next steps:
echo   1. Connect the ESP32 by USB if needed.
echo   2. Start the project with:
echo      npm run dev
echo ==================================================
echo.
pause
exit /b 0

:fail
echo Setup did not complete.
echo.
pause
exit /b 1

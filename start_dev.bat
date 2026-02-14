@echo off
REM Pleiadess - Development Server Startup Script

echo.
echo ========================================
echo Pleiadess
echo Development Server Startup
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.11+ from https://www.python.org/
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/5] Checking backend setup...
cd backend

REM Check if virtual environment exists
if not exist "venv\" (
    echo Creating Python virtual environment...
    python -m venv venv
)

REM Activate virtual environment and install dependencies
call venv\Scripts\activate

echo [2/5] Installing backend dependencies...
pip install -q -r requirements.txt

echo [3/5] Starting backend server...
echo Backend will run at: http://localhost:8000
echo API Docs will be at: http://localhost:8000/docs
echo.
start "Backend - FastAPI" cmd /k "venv\Scripts\activate && uvicorn app.main:app --reload"

REM Give backend time to start
timeout /t 3 /nobreak >nul

cd ..\frontend

echo [4/5] Installing frontend dependencies...
if not exist "node_modules\" (
    call npm install
)

echo [5/5] Starting frontend server...
echo Frontend will run at: http://localhost:5173
echo.
start "Frontend - React + Vite" cmd /k "npm run dev"

echo.
echo ========================================
echo Servers are starting!
echo ========================================
echo.
echo Backend:  http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo Frontend: http://localhost:5173
echo.
echo Press Ctrl+C in each window to stop servers
echo Close this window when done
echo ========================================
echo.

REM Wait a bit then open browser
timeout /t 5 /nobreak >nul
start http://localhost:5173

echo Browser should open automatically...
echo If not, navigate to: http://localhost:5173
echo.
pause

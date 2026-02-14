@echo off
echo Starting Antigravity Influencer Connect...

:: Start Backend
start "Backend Server" cmd /k "cd backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

:: Start Frontend
start "Frontend Server" cmd /k "cd frontend && npm run dev"

echo Waiting for servers to initialize...
timeout /t 10

:: Open Browser
start http://localhost:5173

echo Done! You can close this window, but keep the Backend and Frontend windows open.
pause

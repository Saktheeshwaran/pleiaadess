@echo off
echo ========================================
echo Restarting Backend with Apify Config
echo ========================================
echo.
echo Step 1: Stopping old backend processes...
echo Please press Ctrl+C in ALL backend terminal windows
echo.
pause
echo.
echo Step 2: Starting fresh backend...
call start_backend.bat

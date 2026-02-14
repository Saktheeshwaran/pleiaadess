@echo off
echo ========================================
echo  Project Cleanup Script
echo ========================================
echo.
echo This will move 62 files to _deleted\ folder
echo Files can be restored if needed
echo.
pause

cd /d c:\pleiadess\pleiadessfinal-aws-2-main\pleiadessfinal-aws-2-main\pleiadess-productionv1-main\miai-main\backend

REM Create backup folder if it doesn't exist
if not exist "_deleted" mkdir _deleted

echo.
echo Moving test files...
move /Y test_*.py _deleted\ 2>nul
move /Y test_output.txt _deleted\ 2>nul

echo Moving debug/check scripts...
move /Y check_*.py _deleted\ 2>nul
move /Y debug_*.py _deleted\ 2>nul
move /Y inspect_*.py _deleted\ 2>nul
move /Y final_check.py _deleted\ 2>nul
move /Y verify_autosync.py _deleted\ 2>nul
move /Y gentle_test.py _deleted\ 2>nul
move /Y run_server_test.py _deleted\ 2>nul
move /Y quick_api_test.py _deleted\ 2>nul

echo Moving database fix scripts...
move /Y fix_*.py _deleted\ 2>nul
move /Y clear_social_accounts.py _deleted\ 2>nul
move /Y recreate_db.py _deleted\ 2>nul

echo Moving simple/test scripts...
move /Y simple_*.py _deleted\ 2>nul
move /Y ultra_simple_insta.py _deleted\ 2>nul

echo Moving seed files...
move /Y seed_*.py _deleted\ 2>nul

echo Moving temporary SQL files...
move /Y add_missing_columns.sql _deleted\ 2>nul
move /Y recreate_all_tables.sql _deleted\ 2>nul

echo Moving temporary batch/PowerShell scripts...
move /Y auto_restart.bat _deleted\ 2>nul
move /Y force_restart.bat _deleted\ 2>nul
move /Y force_clean_restart.ps1 _deleted\ 2>nul
move /Y restart_for_youtube.bat _deleted\ 2>nul
move /Y switch_database.bat _deleted\ 2>nul

echo Moving obsolete documentation...
move /Y RESTART_INSTRUCTIONS.md _deleted\ 2>nul
move /Y engagement_rate_method.txt _deleted\ 2>nul

echo.
echo ========================================
echo  Cleanup Complete!
echo ========================================
echo.
echo Files moved to _deleted\ folder
echo.
echo Remaining files in backend root:
dir /B | findstr /V "_deleted"
echo.
pause

@echo off
cd /d "%~dp0"
if not exist .env copy /Y .env.example .env >nul
notepad .env
echo.
echo Save .env, close Notepad, then restart START-7BEE.bat.
pause

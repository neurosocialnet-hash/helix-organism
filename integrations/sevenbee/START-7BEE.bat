@echo off
title DNA MARKET HELIX - 7BEE CRYPTO V1.6
cd /d "%~dp0"
where py >nul 2>nul && (py -3 app.py) || (python app.py)
pause

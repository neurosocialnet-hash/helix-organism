@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar_conectoma_completo.ps1"
if errorlevel 1 echo La instalacion no termino. Revisa el mensaje anterior.
pause

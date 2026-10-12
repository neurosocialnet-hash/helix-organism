@echo off
setlocal
cd /d "%~dp0"
title HELIX - Inicio y comprobacion
echo Iniciando Helix y comprobando sus memorias...
py "%~dp0tools\start_topology.py" --open
if errorlevel 2 (
 echo.
 echo HELIX ABIERTO CON MODULOS DEGRADADOS.
 echo Las memorias con errores no se consideran operativas.
 echo Consulte MEMORY_STARTUP_VALIDATION.json y topology_backend.err.log.
) else if errorlevel 1 (
 echo.
 echo HELIX NO HA COMPLETADO EL ARRANQUE.
 echo Consulte MEMORY_STARTUP_VALIDATION.json y topology_backend.err.log.
) else (
 echo.
 echo HELIX ABIERTO EN http://127.0.0.1:5173/
 echo Puede cerrar esta ventana; los servicios continuaran activos.
)
pause
endlocal

@echo off
title CyberVault Flash Arcade & Telemetry Lab
echo =========================================================
echo  CYBERVAULT // FLASH ARCADE & DEVELOPER TELEMETRY LAB
echo =========================================================
echo Starting Python Starlette + SQLite API Server on http://localhost:8000 ...
echo Press Ctrl+C in this console to stop the server.
echo.

start "" "http://localhost:8000"
python server.py
pause

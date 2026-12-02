@echo off
title Sincronizar Assets Web -> Unity — Album Experimental
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0sincronizar_assets_web.ps1"
echo.
pause

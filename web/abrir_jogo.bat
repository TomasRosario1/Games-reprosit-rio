@echo off
title Album Experimental — Servidor Web Local (Porta 8080)
cd /d "%~dp0"
echo A iniciar o servidor local para carregar modelos GLB, texturas PNG e MP3...
echo Depois abre no teu browser: http://127.0.0.1:8080/ (ou http://localhost:8080/)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor_local.retro" 8080
pause

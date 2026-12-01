@echo off
title Album Experimental — Sincronizar com o Outro PC (GitHub)
cd /d "%~dp0"
echo ============================================================
echo   A SINCRONIZAR JOGO ENTRE OS DOIS PCs VIA GITHUB...
echo ============================================================
powershell -STA -NoProfile -ExecutionPolicy Bypass -File "%~dp0sincronizar_pcs.ps1"
echo.
echo Log completo em: %TEMP%\album_experimental_sync.log
pause

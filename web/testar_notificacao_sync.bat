@echo off
title Testar Notificacao Interativa de Sincronizacao — Album Experimental
cd /d "%~dp0"
powershell -STA -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0sincronizar_pcs.ps1" -Silent -TestNotify

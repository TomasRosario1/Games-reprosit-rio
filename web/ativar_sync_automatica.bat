@echo off
title Ativar Sincronizacao Automatica (5 em 5 min) — Album Experimental
cd /d "%~dp0"
echo A registar tarefa automatica do Windows (sincroniza silenciosamente de 5 em 5 minutos)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$q=[char]34; $vbs=Join-Path (Get-Location).Path 'sync_oculto.vbs'; $a=New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ($q+$vbs+$q); $t=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5); $s=New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 4); Register-ScheduledTask -TaskName 'AlbumExperimentalAutoSync' -Action $a -Trigger $t -Settings $s -Force | Out-Null"
if %ERRORLEVEL% EQU 0 (
  echo.
  echo [OK] Sincronizacao automatica ATIVA neste PC!
  echo      - Corre em segundo plano de 5 em 5 minutos (sem janelas pop-up).
  echo      - Para parar a qualquer momento, executa desativar_sync_automatica.bat
  echo      - Log: %TEMP%\album_experimental_sync.log
) else (
  echo.
  echo [AVISO] Nao foi possivel registar a tarefa automatica. Tenta executar como Administrador.
)
echo.
pause

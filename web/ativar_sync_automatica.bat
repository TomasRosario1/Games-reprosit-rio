@echo off
title Ativar Sincronizacao Automatica (5 em 5 min) — Album Experimental
cd /d "%~dp0"
echo A registar tarefa automatica do Windows (sincroniza silenciosamente de 5 em 5 minutos)...
schtasks /Create /TN "AlbumExperimentalAutoSync" /SC MINUTE /MO 5 /TR "wscript.exe \"%~dp0sync_oculto.vbs\"" /F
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

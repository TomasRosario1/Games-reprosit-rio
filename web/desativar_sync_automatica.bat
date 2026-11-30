@echo off
title Desativar Sincronizacao Automatica — Album Experimental
schtasks /Delete /TN "AlbumExperimentalAutoSync" /F
echo.
echo Sincronizacao automatica removida deste PC.
pause

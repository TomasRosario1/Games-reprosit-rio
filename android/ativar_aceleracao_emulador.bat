@echo off
setlocal
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo ============================================================================
    echo   Permissoes de Administrador necessarias!
    echo   Clica com o botao direito em ativar_aceleracao_emulador.bat
    echo   e escolhe "Executar como administrador".
    echo ============================================================================
    pause
    exit /b 1
)

echo A ativar Windows Hypervisor Platform ^(WHPX^) para o Android Emulator...
dism /online /enable-feature /featurename:HypervisorPlatform /all /norestart
set "DISM_CODE=%errorlevel%"
echo.

if %DISM_CODE% equ 3010 (
    echo [IMPORTANTE] O Windows ativou o HypervisorPlatform. Reinicia o PC para ficar ativo.
) else if %DISM_CODE% neq 0 (
    echo [AVISO] dism terminou com codigo %DISM_CODE%. Se necessario, reinicia o Windows.
) else (
    echo [OK] Feature HypervisorPlatform verificada/ativada.
)

set "EMU_EXE=%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe"
if exist "%EMU_EXE%" (
    echo.
    echo A verificar estado da aceleracao:
    "%EMU_EXE%" -accel-check
)
echo.
pause

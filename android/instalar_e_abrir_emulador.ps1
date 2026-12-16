# ============================================================================
# INSTALAR E ABRIR ANDROID EMULATOR OFICIAL (SEM ANDROID STUDIO)
# - Instala: emulator, system-images;android-34;google_apis;x86_64 e AEHD
# - Cria o dispositivo virtual (AVD) AlbumExperimental_Phone
# - Verifica aceleracao (-accel-check), inicia o emulador e instala o .apk
# ============================================================================
param(
    [switch]$SetupOnly = $false,
    [switch]$LaunchOnly = $false,
    [string]$AvdName = "AlbumExperimental_Phone"
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$androidDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$apkPath = Join-Path $androidDir "dist\AlbumExperimental-Android.apk"
$systemImagePkg = "system-images;android-34;google_apis;x86_64"

function Find-Jdk17 {
    if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
        $verOut = cmd /c "`"$(Join-Path $env:JAVA_HOME 'bin\java.exe')`" -version 2>&1"
        if ($verOut -match '"17\.|"21\.') { return $env:JAVA_HOME }
    }
    $roots = @(
        "C:\Program Files\Java",
        "C:\Program Files\Eclipse Adoptium",
        "C:\Program Files\Microsoft",
        "C:\Program Files\Amazon Corretto"
    )
    foreach ($r in $roots) {
        if (-not (Test-Path $r)) { continue }
        $dirs = Get-ChildItem -Path $r -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'jdk[-_]?17|17\.' } | Sort-Object Name -Descending
        foreach ($d in $dirs) {
            if (Test-Path (Join-Path $d.FullName "bin\javac.exe")) { return $d.FullName }
        }
    }
    return $null
}

function Invoke-AvdCreate {
    param(
        [string]$AvdManagerPath,
        [string]$Name,
        [string]$Package,
        [string]$Device
    )
    $innerCmd = "`"$AvdManagerPath`" create avd --force --name `"$Name`" --package `"$Package`""
    if ($Device) {
        $innerCmd += " --device `"$Device`""
    }
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = "cmd.exe"
    $psi.Arguments = "/c `"$innerCmd`""
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.UseShellExecute = $false
    $proc = [System.Diagnostics.Process]::Start($psi)
    $proc.StandardInput.Write("no`r`nno`r`n")
    $proc.StandardInput.Close()
    $out = $proc.StandardOutput.ReadToEnd()
    $err = $proc.StandardError.ReadToEnd()
    $proc.WaitForExit()
    if ($out) { Write-Host $out.Trim() }
    if ($err) { Write-Host $err.Trim() -ForegroundColor DarkYellow }
    return $proc.ExitCode
}

function Set-IniKey {
    param(
        [System.Collections.Generic.List[string]]$Lines,
        [string]$Key,
        [string]$Value
    )
    $prefix = "$Key="
    for ($i = 0; $i -lt $Lines.Count; $i++) {
        if ($Lines[$i].StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase)) {
            $Lines[$i] = "$Key=$Value"
            return
        }
    }
    $Lines.Add("$Key=$Value")
}

$jdkHome = Find-Jdk17
if (-not $jdkHome) {
    throw "JDK 17 nao encontrado em JAVA_HOME nem em C:\Program Files\Java."
}
$env:JAVA_HOME = $jdkHome
$env:PATH = (Join-Path $jdkHome "bin") + ";" + $env:PATH
Write-Host "[OK] JDK: $jdkHome" -ForegroundColor Green

$sdkRoot = $null
foreach ($cand in @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, (Join-Path $env:LOCALAPPDATA "Android\Sdk"))) {
    if ($cand -and (Test-Path $cand)) { $sdkRoot = $cand; break }
}
if (-not $sdkRoot) {
    throw "Android SDK nao encontrado. Corre primeiro android\compilar_apk.ps1."
}
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$avdHome = Join-Path $env:USERPROFILE ".android\avd"
New-Item -ItemType Directory -Force -Path $avdHome | Out-Null
$env:ANDROID_AVD_HOME = $avdHome

$sdkManager = Join-Path $sdkRoot "cmdline-tools\latest\bin\sdkmanager.bat"
$avdManager = Join-Path $sdkRoot "cmdline-tools\latest\bin\avdmanager.bat"
$emulatorExe = Join-Path $sdkRoot "emulator\emulator.exe"
$adbExe = Join-Path $sdkRoot "platform-tools\adb.exe"

if (-not (Test-Path $sdkManager) -or -not (Test-Path $avdManager) -or -not (Test-Path $adbExe)) {
    throw "Ferramentas Android SDK em falta em $sdkRoot. Corre android\compilar_apk.ps1."
}

if (-not $LaunchOnly) {
    $driveLetter = $sdkRoot.Substring(0, 1)
    $freeGbBefore = [math]::Round(([System.IO.DriveInfo]::new($driveLetter)).AvailableFreeSpace / 1GB, 2)
    Write-Host "[INFO] Espaco livre em ${driveLetter}:\ antes da instalacao: $freeGbBefore GB" -ForegroundColor Cyan
    if ($freeGbBefore -lt 6.0) {
        throw "Espaco livre insuficiente em ${driveLetter}:\ ($freeGbBefore GB). Sao necessarios pelo menos 6 GB."
    }

    Write-Host "[1/4] A aceitar licencas do Android SDK..." -ForegroundColor Cyan
    $yesStream = (1..40 | ForEach-Object { "y" }) -join "`r`n"
    $psiLic = New-Object System.Diagnostics.ProcessStartInfo
    $psiLic.FileName = "cmd.exe"
    $psiLic.Arguments = "/c `"$sdkManager`" --licenses"
    $psiLic.RedirectStandardInput = $true
    $psiLic.RedirectStandardOutput = $true
    $psiLic.RedirectStandardError = $true
    $psiLic.UseShellExecute = $false
    $pLic = [System.Diagnostics.Process]::Start($psiLic)
    $pLic.StandardInput.Write($yesStream)
    $pLic.StandardInput.Close()
    $null = $pLic.StandardOutput.ReadToEnd()
    $null = $pLic.StandardError.ReadToEnd()
    $pLic.WaitForExit()

    $missingPkgs = @()
    if (-not (Test-Path $emulatorExe)) { $missingPkgs += "emulator" }
    if (-not (Test-Path (Join-Path $sdkRoot "system-images\android-34\google_apis\x86_64\system.img"))) { $missingPkgs += $systemImagePkg }

    if ($missingPkgs.Count -gt 0) {
        Write-Host "[2/4] A instalar pacotes Android: $($missingPkgs -join ', ')..." -ForegroundColor Cyan
        & $sdkManager @missingPkgs
        if ($LASTEXITCODE -ne 0) {
            throw "sdkmanager falhou ao instalar pacotes do emulador (codigo $LASTEXITCODE)."
        }
    } else {
        Write-Host "[2/4] Pacotes do Android Emulator ja instalados." -ForegroundColor Green
    }

    if (-not (Test-Path $emulatorExe)) {
        throw "emulator.exe nao encontrado apos instalacao em $emulatorExe."
    }

    $avdConfig = Join-Path $avdHome "$AvdName.avd\config.ini"
    if (-not (Test-Path $avdConfig)) {
        Write-Host "[3/4] A criar dispositivo virtual Android ($AvdName)..." -ForegroundColor Cyan
        $avdCreated = $false
        foreach ($devProfile in @("pixel_6", "pixel", "")) {
            $rc = Invoke-AvdCreate -AvdManagerPath $avdManager -Name $AvdName -Package $systemImagePkg -Device $devProfile
            if ($rc -eq 0 -and (Test-Path $avdConfig)) {
                $avdCreated = $true
                break
            }
        }
        if (-not $avdCreated) {
            throw "Nao foi possivel criar o AVD $AvdName."
        }
    } else {
        Write-Host "[3/4] AVD $AvdName ja existe." -ForegroundColor Green
    }

    $lines = [System.Collections.Generic.List[string]]::new()
    if (Test-Path $avdConfig) {
        $existing = [System.IO.File]::ReadAllLines($avdConfig, [System.Text.Encoding]::UTF8)
        foreach ($l in $existing) { $lines.Add($l) }
    }
    Set-IniKey -Lines $lines -Key "hw.gpu.enabled" -Value "yes"
    Set-IniKey -Lines $lines -Key "hw.gpu.mode" -Value "auto"
    Set-IniKey -Lines $lines -Key "hw.ramSize" -Value "2048"
    Set-IniKey -Lines $lines -Key "hw.keyboard" -Value "yes"
    Set-IniKey -Lines $lines -Key "disk.dataPartition.size" -Value "2048M"
    Set-IniKey -Lines $lines -Key "hw.initialOrientation" -Value "landscape"
    [System.IO.File]::WriteAllLines($avdConfig, $lines.ToArray(), (New-Object System.Text.UTF8Encoding($false)))

    Write-Host "[4/4] A verificar aceleracao de hardware..." -ForegroundColor Cyan
    $oldEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $accelOut = & $emulatorExe -accel-check 2>&1
    $accelCode = $LASTEXITCODE
    $ErrorActionPreference = $oldEap
    $accelOut | ForEach-Object { Write-Host $_ }

    if ($accelCode -eq 0) {
        Write-Output "ACCEL_STATUS=OK"
    } else {
        Write-Output "ACCEL_STATUS=NEEDS_SETUP"
    }

    $freeGbAfter = [math]::Round(([System.IO.DriveInfo]::new($driveLetter)).AvailableFreeSpace / 1GB, 2)
    Write-Output "DISK_FREE_GB=$freeGbAfter"

    if ($SetupOnly) {
        exit 0
    }
}

# Arranque e instalacao do APK
$oldEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
$accelCheckLaunch = & $emulatorExe -accel-check 2>&1
$accelLaunchCode = $LASTEXITCODE
$ErrorActionPreference = $oldEap
if ($accelLaunchCode -ne 0) {
    $accelCheckLaunch | ForEach-Object { Write-Host $_ -ForegroundColor DarkYellow }
    Write-Host ""
    Write-Host "[AVISO] Aceleracao de hardware do emulador ainda nao esta ativa." -ForegroundColor Yellow
    Write-Host "Clica com o botao direito em android\ativar_aceleracao_emulador.bat -> Executar como administrador, e depois abre android\abrir_emulador.bat." -ForegroundColor Yellow
    exit 2
}

function Get-RunningEmulator {
    param([string]$AdbPath)
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $out = cmd /c "`"$AdbPath`" devices 2>&1"
    $ErrorActionPreference = $prev
    return ($out | Select-String -Pattern '^emulator-\d+\s+device')
}

$running = Get-RunningEmulator -AdbPath $adbExe
if (-not $running) {
    Write-Host "[INFO] A iniciar emulador $AvdName..." -ForegroundColor Cyan
    Start-Process -FilePath $emulatorExe -ArgumentList @("-avd", $AvdName, "-gpu", "auto", "-no-boot-anim") | Out-Null
} else {
    Write-Host "[OK] Emulador ja em execucao." -ForegroundColor Green
}

Write-Host "[INFO] A aguardar arranque completo do Android (ate 180s)..." -ForegroundColor Cyan
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$booted = $false
while ($sw.Elapsed.TotalSeconds -lt 180) {
    $devLine = Get-RunningEmulator -AdbPath $adbExe
    if ($devLine) {
        $prev = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        $bootProp = (cmd /c "`"$adbExe`" shell getprop sys.boot_completed 2>&1" | Out-String).Trim()
        $ErrorActionPreference = $prev
        if ($bootProp -eq "1") {
            $booted = $true
            break
        }
    }
    Start-Sleep -Seconds 3
}

if (-not $booted) {
    throw "O emulador nao concluiu o arranque dentro de 180 segundos."
}
Write-Host "[OK] Emulador Android pronto." -ForegroundColor Green

if (Test-Path $apkPath) {
    Write-Host "[INFO] A instalar $apkPath..." -ForegroundColor Cyan
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    & $adbExe install -r $apkPath
    $installCode = $LASTEXITCODE
    $ErrorActionPreference = $prev
    if ($installCode -ne 0) {
        throw "adb install falhou com codigo $installCode."
    }
    Write-Host "[INFO] A abrir Album Experimental no emulador..." -ForegroundColor Cyan
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    & $adbExe shell am start -n pt.odiopuro.albumexperimental/.MainActivity
    $startCode = $LASTEXITCODE
    $ErrorActionPreference = $prev
    if ($startCode -ne 0) {
        throw "Nao foi possivel iniciar a atividade principal no emulador."
    }
    Write-Host "[OK] Jogo aberto no Android Emulator oficial!" -ForegroundColor Green
} else {
    Write-Host "[AVISO] APK nao encontrado em $apkPath. Corre android\compilar_apk.bat para gerar o APK." -ForegroundColor Yellow
}

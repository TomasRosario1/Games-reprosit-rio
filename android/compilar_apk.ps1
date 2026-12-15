# ============================================================================
# COMPILAR APK ANDROID LOCALMENTE (SEM ANDROID STUDIO)
# - Deteta o JDK 17 existente
# - Instala apenas Android Command-Line Tools + SDK 34 + Build-Tools 34.0.0
# - Gera Gradle Wrapper 8.7 se necessario e compila android\dist\AlbumExperimental-Android.apk
# ============================================================================
param(
    [switch]$Release = $false
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls13 } catch {}

function Invoke-FastDownload($url, $dest) {
    $curlCmd = Get-Command curl.exe -ErrorAction SilentlyContinue
    if ($curlCmd) {
        & $curlCmd.Source -fL --retry 3 --connect-timeout 20 -o $dest $url
        if ($LASTEXITCODE -eq 0 -and (Test-Path $dest)) { return }
    }
    $wc = New-Object System.Net.WebClient
    try { $wc.DownloadFile($url, $dest) } finally { $wc.Dispose() }
}

$androidDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$distDir = Join-Path $androidDir "dist"
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

Write-Host "=====================================================" -ForegroundColor Yellow
Write-Host "  ALBUM EXPERIMENTAL - Compilador Android APK Local" -ForegroundColor Yellow
Write-Host "=====================================================" -ForegroundColor Yellow

# 1. Localizar JDK 17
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

$jdkHome = Find-Jdk17
if (-not $jdkHome) {
    throw "JDK 17 nao encontrado em JAVA_HOME nem em C:\Program Files\Java. Instala o JDK 17 e tenta novamente."
}
$env:JAVA_HOME = $jdkHome
$env:PATH = (Join-Path $jdkHome "bin") + ";" + $env:PATH
if (-not $env:GRADLE_USER_HOME) {
    $env:GRADLE_USER_HOME = Join-Path $env:LOCALAPPDATA "Gradle\user-home"
}
New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME | Out-Null
Write-Host "[OK] JDK: $jdkHome" -ForegroundColor Green
Write-Host "[OK] Gradle Home: $env:GRADLE_USER_HOME" -ForegroundColor Green

# 2. Localizar ou instalar Android SDK minimo (apenas Command-Line Tools)
$sdkRoot = $null
foreach ($cand in @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, (Join-Path $env:LOCALAPPDATA "Android\Sdk"))) {
    if ($cand -and (Test-Path $cand)) { $sdkRoot = $cand; break }
}
if (-not $sdkRoot) {
    $sdkRoot = Join-Path $env:LOCALAPPDATA "Android\Sdk"
    New-Item -ItemType Directory -Force -Path $sdkRoot | Out-Null
}
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot

$sdkManager = Join-Path $sdkRoot "cmdline-tools\latest\bin\sdkmanager.bat"
if (-not (Test-Path $sdkManager)) {
    Write-Host "[1/4] A descarregar Android Command-Line Tools (sem Android Studio)..." -ForegroundColor Cyan
    $tmpZip = Join-Path $env:TEMP "android-cmdline-tools.zip"
    $tmpExtract = Join-Path $env:TEMP ("android-cmdline-extract-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Force -Path $tmpExtract | Out-Null

    $dlUrls = @(
        "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip",
        "https://dl.android.google.com/android/repository/commandlinetools-win-11076708_latest.zip"
    )
    $downloaded = $false
    foreach ($u in $dlUrls) {
        try {
            Invoke-FastDownload $u $tmpZip
            if ((Test-Path $tmpZip) -and ((Get-Item $tmpZip).Length -gt 50MB)) {
                $downloaded = $true
                break
            }
        } catch {
            Write-Host "Aviso ao descarregar de ${u}: $($_.Exception.Message)" -ForegroundColor DarkYellow
        }
    }
    if (-not $downloaded) { throw "Falha ao descarregar Android Command-Line Tools." }

    Expand-Archive -Path $tmpZip -DestinationPath $tmpExtract -Force
    $cmdlineParent = Join-Path $sdkRoot "cmdline-tools"
    $latestDir = Join-Path $cmdlineParent "latest"
    New-Item -ItemType Directory -Force -Path $cmdlineParent | Out-Null
    if (Test-Path $latestDir) { Remove-Item -Recurse -Force $latestDir }

    $extractedInner = Join-Path $tmpExtract "cmdline-tools"
    if (-not (Test-Path $extractedInner)) {
        $foundBin = Get-ChildItem -Path $tmpExtract -Recurse -Filter "sdkmanager.bat" | Select-Object -First 1
        if (-not $foundBin) { throw "sdkmanager.bat nao encontrado no ficheiro descarregado." }
        $extractedInner = Split-Path -Parent (Split-Path -Parent $foundBin.FullName)
    }
    Move-Item -Path $extractedInner -Destination $latestDir -Force
    Remove-Item -Force $tmpZip -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force $tmpExtract -ErrorAction SilentlyContinue
}
Write-Host "[OK] Android SDK: $sdkRoot" -ForegroundColor Green

$needPlatform = -not (Test-Path (Join-Path $sdkRoot "platforms\android-34\android.jar"))
$needBuildTools = -not (Test-Path (Join-Path $sdkRoot "build-tools\34.0.0\d8.bat"))
$needPlatformTools = -not (Test-Path (Join-Path $sdkRoot "platform-tools\adb.exe"))

if ($needPlatform -or $needBuildTools -or $needPlatformTools) {
    Write-Host "[2/4] A aceitar licencas e instalar Android SDK Platform 34 & Build-Tools..." -ForegroundColor Cyan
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

    & $sdkManager "platform-tools" "platforms;android-34" "build-tools;34.0.0"
    if ($LASTEXITCODE -ne 0) { throw "sdkmanager falhou ao instalar componentes Android 34 (codigo $LASTEXITCODE)." }
} else {
    Write-Host "[OK] Android SDK 34 e Build-Tools 34.0.0 ja instalados." -ForegroundColor Green
}

# 3. Escrever android\local.properties com o caminho escapado do SDK
$escapedSdk = ($sdkRoot -replace '\\', '\\') -replace ':', '\:'
$localPropsPath = Join-Path $androidDir "local.properties"
[System.IO.File]::WriteAllText($localPropsPath, "sdk.dir=$escapedSdk`r`n", (New-Object System.Text.UTF8Encoding($false)))

# 4. Garantir Gradle Wrapper 8.7 (bootstrap automatico se gradle-wrapper.jar faltar)
$wrapperJar = Join-Path $androidDir "gradle\wrapper\gradle-wrapper.jar"
$gradlewBat = Join-Path $androidDir "gradlew.bat"
if (-not (Test-Path $wrapperJar) -or -not (Test-Path $gradlewBat)) {
    Write-Host "[3/4] A preparar Gradle 8.7 Wrapper..." -ForegroundColor Cyan
    $gradleBase = Join-Path $env:LOCALAPPDATA "Gradle"
    $gradleHome = Join-Path $gradleBase "gradle-8.7"
    $gradleBin = Join-Path $gradleHome "bin\gradle.bat"
    $gradleJarCheck = Join-Path $gradleHome "lib\gradle-launcher-8.7.jar"
    if (-not (Test-Path $gradleBin) -or -not (Test-Path $gradleJarCheck)) {
        if (Test-Path $gradleHome) { Remove-Item -Recurse -Force $gradleHome -ErrorAction SilentlyContinue }
        New-Item -ItemType Directory -Force -Path $gradleBase | Out-Null
        $gZip = Join-Path $env:TEMP "gradle-8.7-bin.zip"
        Invoke-FastDownload "https://services.gradle.org/distributions/gradle-8.7-bin.zip" $gZip
        Expand-Archive -Path $gZip -DestinationPath $gradleBase -Force
        Remove-Item -Force $gZip -ErrorAction SilentlyContinue
    }
    Push-Location $androidDir
    try {
        & $gradleBin wrapper --gradle-version 8.7 --distribution-type bin --no-daemon
        if ($LASTEXITCODE -ne 0) { throw "Falha ao gerar Gradle Wrapper (codigo $LASTEXITCODE)." }
    } finally {
        Pop-Location
    }
} else {
    Write-Host "[OK] Gradle Wrapper pronto." -ForegroundColor Green
}

# 5. Compilar APK
$taskName = if ($Release) { "assembleRelease" } else { "assembleDebug" }
Write-Host "[4/4] A compilar APK ($taskName)..." -ForegroundColor Cyan
Push-Location $androidDir
try {
    & $gradlewBat $taskName --no-daemon
    if ($LASTEXITCODE -ne 0) { throw "Gradle $taskName falhou com codigo $LASTEXITCODE." }
} finally {
    Pop-Location
}

$srcApk = if ($Release) {
    Join-Path $androidDir "app\build\outputs\apk\release\app-release-unsigned.apk"
} else {
    Join-Path $androidDir "app\build\outputs\apk\debug\app-debug.apk"
}
if (-not (Test-Path $srcApk)) { throw "APK nao encontrado em $srcApk" }

$destApk = Join-Path $distDir "AlbumExperimental-Android.apk"
Copy-Item -Path $srcApk -Destination $destApk -Force
$sizeMb = [Math]::Round((Get-Item $destApk).Length / 1MB, 2)

Write-Host ""
Write-Host "[SUCESSO] APK gerado com sucesso!" -ForegroundColor Green
Write-Host "  Ficheiro: $destApk" -ForegroundColor White
Write-Host "  Tamanho:  $sizeMb MB" -ForegroundColor White
Write-Host "  Para instalar no telemovel: copia para o Android e abre no Gestor de Ficheiros (ou 'adb install -r \"$destApk\"')." -ForegroundColor Cyan

# ============================================================================
# SINCRONIZACAO AUTOMATICA ENTRE PCs — Album Experimental (Games-reprosit-rio)
# Mantem os 2 PCs + GitHub + GitHub Pages (24/7) sempre atualizados!
# Log guardado em %TEMP% (fora do repositorio para nunca gerar commits vazios)
# ============================================================================
param(
    [switch]$Silent
)

$ErrorActionPreference = "Continue"
$extraPaths = @("C:\Program Files\Git\cmd", "C:\Program Files\GitHub CLI")
$wingetRoot = Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Packages"
if (Test-Path $wingetRoot) {
    Get-ChildItem -Path $wingetRoot -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -like "Git.MinGit*" } | ForEach-Object {
        $c = Join-Path $_.FullName "cmd"
        if (Test-Path $c) { $extraPaths += $c }
    }
    Get-ChildItem -Path $wingetRoot -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -like "GitHub.cli*" } | ForEach-Object {
        $b = Join-Path $_.FullName "bin"
        if (Test-Path $b) { $extraPaths += $b }
    }
}
$env:PATH = (($extraPaths -join ";") + ";" + $env:PATH)

$git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $git) {
    foreach ($p in $extraPaths) {
        $cand = Join-Path $p "git.exe"
        if (Test-Path $cand) { $git = $cand; break }
    }
}

$logFile  = Join-Path $env:TEMP "album_experimental_sync.log"
$lockFile = Join-Path $env:TEMP "album_experimental_sync.lock"

function Write-Log($msg) {
    $stamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$stamp] [$env:COMPUTERNAME] $msg"
    Add-Content -Path $logFile -Value $line -Encoding UTF8 -ErrorAction SilentlyContinue
    if (-not $Silent) { Write-Host $line }
}

if (-not $git) {
    Write-Log "ERRO: Git nao encontrado neste PC. Instala Git for Windows (winget install Git.Git)."
    exit 1
}

# Evitar execucoes simultaneas
if (Test-Path $lockFile) {
    $age = (Get-Date) - (Get-Item $lockFile).LastWriteTime
    if ($age.TotalMinutes -lt 4) {
        Write-Log "Sync ja em curso noutro processo — a ignorar."
        exit 0
    }
}
Set-Content -Path $lockFile -Value $PID -Encoding ASCII -ErrorAction SilentlyContinue

try {
    $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    Set-Location $scriptDir
    $repoRoot = (& $git rev-parse --show-toplevel 2>$null).Trim()
    if (-not $repoRoot) {
        Write-Log "ERRO: Esta pasta nao esta dentro de um repositorio Git."
        exit 1
    }
    Set-Location $repoRoot

    # Garantir identidade git configurada para auto-commits
    $uName = (& $git config user.name 2>$null)
    if (-not $uName) { & $git config user.name "TomasRosario1" }
    $uEmail = (& $git config user.email 2>$null)
    if (-not $uEmail) { & $git config user.email "TomasRosario1@users.noreply.github.com" }

    # 1. Se houver alteracoes locais, fazer commit limpo antes de sincronizar
    $dirty = (& $git status --porcelain 2>$null)
    if ($dirty) {
        $ts = Get-Date -Format "yyyy-MM-dd HH:mm"
        Write-Log "Alteracoes locais detetadas — a guardar commit..."
        & $git add -A | Out-Null
        & $git commit -m "Sync automatico ($env:COMPUTERNAME - $ts)" | Out-Null
    }

    # 2. Trazer novidades do outro PC via GitHub (pull --rebase seguro)
    & $git fetch origin main 2>&1 | Out-Null
    $behind = (& $git rev-list --count HEAD..origin/main 2>$null)
    if ([int]$behind -gt 0) {
        Write-Log "A receber $behind commit(s) do outro PC..."
        $pullOut = & $git pull --rebase --autostash origin main 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Log "AVISO: Conflito ao aplicar rebase — a reverter para manter o repositorio seguro. Detalhe: $pullOut"
            & $git rebase --abort 2>&1 | Out-Null
            exit 2
        }
        Write-Log "Recebido com sucesso do GitHub!"
    }

    # 3. Enviar novidades deste PC para o GitHub (atualiza o outro PC e o GitHub Pages!)
    $ahead = (& $git rev-list --count origin/main..HEAD 2>$null)
    if ([int]$ahead -gt 0) {
        Write-Log "A enviar $ahead commit(s) para o GitHub..."
        $pushOut = & $git push origin main 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Log "ERRO no push: $pushOut"
            exit 3
        }
        Write-Log "Enviado com sucesso! Outro PC e GitHub Pages atualizados."
    } elseif ([int]$behind -eq 0 -and -not $dirty) {
        Write-Log "Ja estava 100% sincronizado com o outro PC."
    }
} finally {
    Remove-Item -Path $lockFile -Force -ErrorAction SilentlyContinue
}

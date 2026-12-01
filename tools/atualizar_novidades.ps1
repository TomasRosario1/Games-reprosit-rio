# ============================================================================
# ATUALIZAR ABA DE ULTIMAS ALTERACOES NO README.md (GitHub)
# Gera automaticamente a lista legivel dos ultimos commits dentro do bloco
# <!-- AUTO-NOVIDADES:START --> ... <!-- AUTO-NOVIDADES:END --> do README.md.
# ============================================================================
param(
    [int]$MaxCommits = 12
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot  = Split-Path -Parent $scriptDir
$readmePath = Join-Path $repoRoot "README.md"

if (-not (Test-Path $readmePath)) {
    throw "README.md nao encontrado em $readmePath"
}

$git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $git) { $git = "git" }

Set-Location $repoRoot

$raw = & $git log -n $MaxCommits --date=format:"%d/%m %H:%M" --pretty=format:"%h|%ad|%s"
$rows = @()
$rows += "| Data | Registo | Zona | Resumo da Altera$([char]0x00E7)$([char]0x00E3)o |"
$rows += "| :--- | :--- | :--- | :--- |"

foreach ($line in $raw) {
    if (-not $line -or -not $line.Contains("|")) { continue }
    $parts = $line -split "\|", 3
    $hash = $parts[0].Trim()
    $date = $parts[1].Trim()
    $subj = $parts[2].Trim()

    $files = @(& $git diff-tree --no-commit-id --name-only -r $hash 2>$null | Where-Object { $_ -ne "" })
    $hasGame = $false
    $hasCode = $false
    foreach ($f in $files) {
        if ($f -match "^web/(assets|musicas|index\.html|versao-|sandbox|mapa-lidar)" -or $f -match "^(Fotos|Mapa|scenes|assets)/") { $hasGame = $true }
        if ($f -match "\.(js|css|ps1|bat|vbs|gd|py|sh|json)$" -or $f -match "^(tools|scripts|docs|README\.md|NOVIDADES\.md|AGENTS\.md)") { $hasCode = $true }
    }
    $zone = if ($hasGame -and $hasCode) { "Jogo + C$([char]0x00F3)digo" } elseif ($hasGame) { "Jogo / Visual" } else { "C$([char]0x00F3)digo / Docs" }

    # Se for um commit de sync automatico, acrescenta os ficheiros reais tocados para ficar claro!
    $desc = $subj
    if ($subj -like "Sync automatico*" -and $files.Count -gt 0) {
        $preview = ($files | Select-Object -First 3) -join ", "
        if ($files.Count -gt 3) { $preview += " (+$($files.Count - 3))" }
        $desc = "$subj — ``$preview``"
    }
    $desc = $desc.Replace("|", "\|")
    $rows += "| $date | ``$hash`` | $zone | $desc |"
}

$stamp = Get-Date -Format "dd/MM/yyyy HH:mm"
$block = @(
    "<!-- AUTO-NOVIDADES:START -->",
    "_Atualizado em: **$stamp** (branch ``main``)_",
    "",
    ($rows -join "`r`n"),
    "<!-- AUTO-NOVIDADES:END -->"
) -join "`r`n"

$content = [System.IO.File]::ReadAllText($readmePath, [System.Text.Encoding]::UTF8)
$pattern = "(?s)<!-- AUTO-NOVIDADES:START -->.*?<!-- AUTO-NOVIDADES:END -->"
if ($content -notmatch $pattern) {
    throw "Marcadores AUTO-NOVIDADES nao encontrados em README.md"
}

$updated = [regex]::Replace($content, $pattern, [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $block })
[System.IO.File]::WriteAllText($readmePath, $updated, [System.Text.UTF8Encoding]::new($false))
Write-Host "[OK] Bloco de ultimas alteracoes atualizado em README.md ($($rows.Count - 2) registos)."

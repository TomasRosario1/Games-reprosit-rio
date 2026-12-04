# ============================================================================
# SINCRONIZACAO AUTOMATICA INTERATIVA ENTRE PCs — Album Experimental
# Mantem os 2 PCs + GitHub + GitHub Pages (24/7) sempre atualizados
# com notificacoes interativas no canto inferior direito do Windows!
# Log guardado em %TEMP% (fora do repositorio para nunca gerar commits vazios)
# ============================================================================
param(
    [switch]$Silent,
    [switch]$NoNotify,
    [switch]$TestNotify
)

$ErrorActionPreference = "Continue"

# Desliga todas as notificacoes e avisos por agora
$NoNotify = $true

# So corre se a janela do Antigravity estiver mesmo aberta (ignora processos em segundo plano)
$appAberto = Get-Process -Name "*Antigravity*" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 }
if (-not $appAberto) {
    exit 0
}

# Helper 100% imune a encoding do PowerShell 5.1 (evita acentos corrompidos nas notificacoes)
function U([string]$text) {
    return [regex]::Replace($text, '\\u([0-9A-Fa-f]{4})', {
        param($m)
        [char][int]("0x" + $m.Groups[1].Value)
    })
}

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
$onlineUrl = "https://tomasrosario1.github.io/Games-reprosit-rio/"
$localUrl  = "http://127.0.0.1:8080/?menu=1"

# Cor propria por PC: Verde no PC principal (DESKTOP-PD7LLOA), Amarelo neste portatil (LAPTOP-JJD9PM6T)
$isPrimaryPC = ($env:COMPUTERNAME -ieq "DESKTOP-PD7LLOA")
$pcAccent    = if ($isPrimaryPC) { "#2ed573" } else { "#f2b705" }

function Write-Log($msg) {
    $stamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$stamp] [$env:COMPUTERNAME] $msg"
    Add-Content -Path $logFile -Value $line -Encoding UTF8 -ErrorAction SilentlyContinue
    if (-not $Silent) { Write-Host $line }
}

function Open-GameUrl([string]$preferredUrl) {
    try {
        Start-Process $preferredUrl | Out-Null
    } catch {}
}

function Test-LocalServerUp {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $ar = $client.BeginConnect("127.0.0.1", 8080, $null, $null)
        $ok = $ar.AsyncWaitHandle.WaitOne(250, $false)
        if ($ok) { $client.EndConnect($ar) }
        $client.Close()
        return [bool]$ok
    } catch {
        return $false
    }
}

# ============================================================================
# NOTIFICACAO INTERATIVA NATIVA DO WINDOWS (canto inferior direito, clicavel!)
# ============================================================================
function Show-SyncNotification {
    param(
        [string]$Title,
        [string]$Body,
        [string]$AccentHex = $pcAccent,
        [array]$Buttons = @(@{ Label = "OK"; Value = "ok"; Primary = $true }),
        [int]$TimeoutSeconds = 5,
        [string]$DefaultOnTimeout = "ok",
        [string]$TimeoutTemplate = "",
        [string]$Sound = "info"
    )

    if ($NoNotify) { return $DefaultOnTimeout }

    try {
        Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
        Add-Type -AssemblyName System.Drawing -ErrorAction Stop
        [System.Windows.Forms.Application]::EnableVisualStyles()
    } catch {
        Write-Log "AVISO: WinForms indisponivel para notificacao ($($_.Exception.Message))."
        return $DefaultOnTimeout
    }

    $resultBox = [PSCustomObject]@{ Value = $DefaultOnTimeout }

    $bgColor     = [System.Drawing.ColorTranslator]::FromHtml("#11131a")
    $panelColor  = [System.Drawing.ColorTranslator]::FromHtml("#171a24")
    $borderColor = [System.Drawing.ColorTranslator]::FromHtml($AccentHex)
    $accentColor = [System.Drawing.ColorTranslator]::FromHtml($AccentHex)
    $textColor   = [System.Drawing.ColorTranslator]::FromHtml("#f3f5f8")
    $mutedColor  = [System.Drawing.ColorTranslator]::FromHtml("#9ca3af")
    $btnBg       = [System.Drawing.ColorTranslator]::FromHtml("#222634")
    $btnBorder   = [System.Drawing.ColorTranslator]::FromHtml("#3c4358")
    $dangerBg    = [System.Drawing.ColorTranslator]::FromHtml("#c0392b")

    $cardW = 418
    $bodyLines = @($Body -split "`r?`n")
    $estLines = 0
    foreach ($bl in $bodyLines) {
        $estLines += [Math]::Max(1, [Math]::Ceiling(($bl.Length + 1) / 50.0))
    }
    $bodyH = [Math]::Max(46, [Math]::Min(138, ($estLines * 17) + 10))
    $cardH = 44 + $bodyH + 22 + 44 + 14

    $form = New-Object System.Windows.Forms.Form
    $form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
    $form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
    $form.TopMost = $true
    $form.ShowInTaskbar = $false
    $form.BackColor = $borderColor
    $form.Size = New-Object System.Drawing.Size($cardW, $cardH)

    $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    $form.Location = New-Object System.Drawing.Point(($wa.Right - $cardW - 16), ($wa.Bottom - $cardH - 16))

    # Painel interior (cria moldura fina de 1px na cor de destaque)
    $inner = New-Object System.Windows.Forms.Panel
    $inner.BackColor = $bgColor
    $inner.Location = New-Object System.Drawing.Point(1, 1)
    $inner.Size = New-Object System.Drawing.Size(($cardW - 2), ($cardH - 2))
    $form.Controls.Add($inner)

    # Barra vertical lateral de destaque
    $stripe = New-Object System.Windows.Forms.Panel
    $stripe.BackColor = $accentColor
    $stripe.Location = New-Object System.Drawing.Point(0, 0)
    $stripe.Size = New-Object System.Drawing.Size(5, ($cardH - 2))
    $inner.Controls.Add($stripe)

    # Cabecalho
    $lblTitle = New-Object System.Windows.Forms.Label
    $lblTitle.Text = $Title
    $lblTitle.ForeColor = $accentColor
    $lblTitle.Font = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)
    $lblTitle.Location = New-Object System.Drawing.Point(16, 12)
    $lblTitle.Size = New-Object System.Drawing.Size(($cardW - 52), 22)
    $inner.Controls.Add($lblTitle)

    # Botao fechar (X)
    $btnClose = New-Object System.Windows.Forms.Button
    $btnClose.Text = "X"
    $btnClose.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $btnClose.FlatAppearance.BorderSize = 0
    $btnClose.BackColor = $bgColor
    $btnClose.ForeColor = $mutedColor
    $btnClose.Font = New-Object System.Drawing.Font("Segoe UI", 8.5, [System.Drawing.FontStyle]::Bold)
    $btnClose.Location = New-Object System.Drawing.Point(($cardW - 34), 8)
    $btnClose.Size = New-Object System.Drawing.Size(24, 24)
    $btnClose.Cursor = [System.Windows.Forms.Cursors]::Hand
    $btnClose.Add_Click({
        $resultBox.Value = "close"
        $form.Close()
    })
    $inner.Controls.Add($btnClose)

    # Corpo da mensagem
    $lblBody = New-Object System.Windows.Forms.Label
    $lblBody.Text = $Body
    $lblBody.ForeColor = $textColor
    $lblBody.Font = New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Regular)
    $lblBody.Location = New-Object System.Drawing.Point(16, 40)
    $lblBody.Size = New-Object System.Drawing.Size(($cardW - 30), $bodyH)
    $inner.Controls.Add($lblBody)

    # Rodape de contagem regressiva
    $countdownY = 42 + $bodyH
    $lblTimer = New-Object System.Windows.Forms.Label
    $lblTimer.ForeColor = $mutedColor
    $lblTimer.Font = New-Object System.Drawing.Font("Segoe UI", 8, [System.Drawing.FontStyle]::Regular)
    $lblTimer.Location = New-Object System.Drawing.Point(16, $countdownY)
    $lblTimer.Size = New-Object System.Drawing.Size(($cardW - 30), 18)
    $inner.Controls.Add($lblTimer)

    # Barra de botoes clicaveis
    $btnY = $countdownY + 24
    $btnPanel = New-Object System.Windows.Forms.Panel
    $btnPanel.BackColor = $panelColor
    $btnPanel.Location = New-Object System.Drawing.Point(5, ($btnY - 6))
    $btnPanel.Size = New-Object System.Drawing.Size(($cardW - 7), 48)
    $inner.Controls.Add($btnPanel)

    $count = [Math]::Max(1, $Buttons.Count)
    $gap = 8
    $availW = ($cardW - 32) - ($gap * ($count - 1))
    $btnW = [Math]::Floor($availW / $count)
    $curX = 11

    foreach ($bDef in $Buttons) {
        $btn = New-Object System.Windows.Forms.Button
        $btn.Text = $bDef.Label
        $btn.Tag = $bDef.Value
        $btn.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
        $btn.Location = New-Object System.Drawing.Point($curX, 9)
        $btn.Size = New-Object System.Drawing.Size($btnW, 30)
        $btn.Cursor = [System.Windows.Forms.Cursors]::Hand
        $btn.Font = New-Object System.Drawing.Font("Segoe UI", 8.8, [System.Drawing.FontStyle]::Bold)

        if ($bDef.Primary) {
            $btn.BackColor = $accentColor
            $btn.ForeColor = [System.Drawing.Color]::Black
            $btn.FlatAppearance.BorderSize = 0
        } elseif ($bDef.Danger) {
            $btn.BackColor = $dangerBg
            $btn.ForeColor = [System.Drawing.Color]::White
            $btn.FlatAppearance.BorderSize = 0
        } else {
            $btn.BackColor = $btnBg
            $btn.ForeColor = $textColor
            $btn.FlatAppearance.BorderSize = 1
            $btn.FlatAppearance.BorderColor = $btnBorder
        }

        $btn.Add_Click({
            param($sender, $e)
            $resultBox.Value = [string]$sender.Tag
            $form.Close()
        })
        $btnPanel.Controls.Add($btn)
        $curX += $btnW + $gap
    }

    # Temporizador de fecho automatico (nunca bloqueia a sincronizacao se estiveres longe do PC!)
    $remaining = [PSCustomObject]@{ Sec = [Math]::Max(3, $TimeoutSeconds) }
    $updateCountdownText = {
        if ($TimeoutTemplate) {
            $lblTimer.Text = ($TimeoutTemplate -f $remaining.Sec)
        } else {
            $lblTimer.Text = (U ("Fecha automaticamente em {0}s" -f $remaining.Sec))
        }
    }
    & $updateCountdownText

    $timer = New-Object System.Windows.Forms.Timer
    $timer.Interval = 1000
    $timer.Add_Tick({
        $remaining.Sec -= 1
        if ($remaining.Sec -le 0) {
            $timer.Stop()
            $resultBox.Value = $DefaultOnTimeout
            $form.Close()
        } else {
            & $updateCountdownText
        }
    })

    $form.Add_Shown({
        if ($Sound -eq "warn") {
            [System.Media.SystemSounds]::Exclamation.Play()
        } elseif ($Sound -eq "info") {
            [System.Media.SystemSounds]::Asterisk.Play()
        }
        $timer.Start()
    })
    $form.Add_FormClosed({
        $timer.Stop()
        $timer.Dispose()
    })

    [void]$form.ShowDialog()
    $form.Dispose()
    return $resultBox.Value
}

# Modo de teste rapido (sem mexer no git)
if ($TestNotify) {
    $ans = Show-SyncNotification `
        -Title (U "\u00c1lbum Experimental \u00b7 Notifica\u00e7\u00e3o de Sincroniza\u00e7\u00e3o") `
        -Body (U "As notifica\u00e7\u00f5es interativas est\u00e3o ativas em $env:COMPUTERNAME!`nSempre que chegarem novidades do outro PC, houver conflito ou algo para enviar, vais poder ver e responder aqui.") `
        -AccentHex $pcAccent `
        -Buttons @(
            @{ Label = "Testar Resposta"; Value = "ok_test"; Primary = $true },
            @{ Label = "Abrir Jogo"; Value = "open_game"; Primary = $false },
            @{ Label = "Fechar"; Value = "close"; Primary = $false }
        ) `
        -TimeoutSeconds 5 `
        -DefaultOnTimeout "close" `
        -TimeoutTemplate (U "Notifica\u00e7\u00e3o de teste \u00b7 fecha em {0}s")

    if ($ans -eq "ok_test") {
        Show-SyncNotification `
            -Title (U "\u00c1lbum Experimental \u00b7 Resposta Confirmada") `
            -Body (U "Perfeito! Recebemos o teu clique. A sincroniza\u00e7\u00e3o de 5 em 5 minutos vai avisar-te aqui sempre que houver novidades.") `
            -AccentHex $pcAccent `
            -Buttons @(@{ Label = "OK"; Value = "ok"; Primary = $true }) `
            -TimeoutSeconds 5 `
            -DefaultOnTimeout "ok" | Out-Null
    } elseif ($ans -eq "open_game") {
        $target = if (Test-LocalServerUp) { $localUrl } else { $onlineUrl }
        Open-GameUrl $target
    }
    exit 0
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

    # 1. Verificar novidades no GitHub primeiro (sem mexer ainda nos ficheiros locais!)
    $fetchOut = & $git fetch origin main 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Log "AVISO: Sem ligacao ao GitHub nesta tentativa ($fetchOut)."
        exit 0
    }

    $dirtyLines = @(& $git status --porcelain 2>$null | Where-Object { $_.Trim() -ne "" })
    $dirtyCount = $dirtyLines.Count
    $behind = [int]((& $git rev-list --count HEAD..origin/main 2>$null) | Select-Object -First 1)
    $ahead  = [int]((& $git rev-list --count origin/main..HEAD 2>$null) | Select-Object -First 1)

    # Nada mudou em nenhum dos lados -> 100% silencioso (zero spam!)
    if ($behind -eq 0 -and $ahead -eq 0 -and $dirtyCount -eq 0) {
        Write-Log "Ja estava 100% sincronizado com o outro PC."
        exit 0
    }

    # ========================================================================
    # CENARIO A: CHEGARAM ALTERACOES NOVAS DO OUTRO PC ($behind > 0)
    # ========================================================================
    if ($behind -gt 0) {
        $incomingLogs = @(& $git log --pretty=format:"- %s" -n 3 HEAD..origin/main 2>$null)
        $summaryText = ($incomingLogs -join "`n")
        if (-not $summaryText) { $summaryText = "- Novas altera\u00e7\u00f5es no reposit\u00f3rio" }

        $bodyMsg = (U ("Chegaram {0} altera\u00e7\u00e3o(\u00f5es) do outro PC:`n{1}" -f $behind, $summaryText))
        $defaultAct = if ($dirtyCount -eq 0) { "update" } else { "defer" }
        $timeoutSec = 5
        $timeoutTpl = if ($dirtyCount -eq 0) {
            U "Atualiza automaticamente em {0}s (ou responde abaixo)"
        } else {
            (U "Tens {0} ficheiro(s) locais por guardar \u00b7 fecha sem alterar em {{0}}s") -f $dirtyCount
        }

        $choice = Show-SyncNotification `
            -Title (U "\u00c1lbum Experimental \u00b7 Novidades do outro PC") `
            -Body $bodyMsg `
            -AccentHex $pcAccent `
            -Buttons @(
                @{ Label = "Atualizar Agora"; Value = "update"; Primary = $true },
                @{ Label = "Adiar (5 min)"; Value = "defer"; Primary = $false }
            ) `
            -TimeoutSeconds $timeoutSec `
            -DefaultOnTimeout $defaultAct `
            -TimeoutTemplate $timeoutTpl `
            -Sound "info"

        if ($choice -ne "update") {
            Write-Log "Utilizador adiou atualizacao de $behind commit(s) do outro PC."
            exit 0
        }

        if ($dirtyCount -gt 0) {
            $ts = Get-Date -Format "yyyy-MM-dd HH:mm"
            Write-Log "A guardar $dirtyCount ficheiro(s) locais antes de atualizar..."
            & $git add -A | Out-Null
            & $git commit -m "Sync automatico ($env:COMPUTERNAME - $ts)" | Out-Null
        }

        Write-Log "A receber $behind commit(s) do outro PC..."
        $pullOut = & $git pull --rebase --autostash origin main 2>&1
        if ($LASTEXITCODE -ne 0) {
            $conflictFiles = @(& $git diff --name-only --diff-filter=U 2>$null)
            $conflictList = if ($conflictFiles.Count -gt 0) { ($conflictFiles -join ", ") } else { "ficheiro partilhado" }
            Write-Log "AVISO: Conflito em [$conflictList] — a reverter rebase e pedir decisao. Detalhe: $pullOut"
            & $git rebase --abort 2>&1 | Out-Null

            $conflictChoice = Show-SyncNotification `
                -Title (U "\u00c1lbum Experimental \u00b7 Conflito entre os 2 PCs") `
                -Body (U ("Os dois PCs alteraram o mesmo ficheiro: {0}`nEscolhe como queres resolver (criamos backup autom\u00e1tico se escolheres o outro PC):" -f $conflictList)) `
                -AccentHex "#ff4757" `
                -Buttons @(
                    @{ Label = "Usar Outro PC"; Value = "take_remote"; Primary = $false; Danger = $true },
                    @{ Label = "Manter Este PC"; Value = "keep_local"; Primary = $true },
                    @{ Label = "Decidir Depois"; Value = "defer"; Primary = $false }
                ) `
                -TimeoutSeconds 5 `
                -DefaultOnTimeout "defer" `
                -TimeoutTemplate (U "Sem resposta, mant\u00e9m tudo seguro e fecha em {0}s") `
                -Sound "warn"

            if ($conflictChoice -eq "take_remote") {
                $bName = "backup-sync-" + (Get-Date -Format "yyyyMMdd-HHmmss")
                & $git branch $bName 2>&1 | Out-Null
                & $git reset --hard origin/main 2>&1 | Out-Null
                Write-Log "Conflito resolvido: aplicada versao do outro PC (backup local criado na branch $bName)."
                $doneAct = Show-SyncNotification `
                    -Title (U "\u00c1lbum Experimental \u00b7 Sincronizado com o Outro PC") `
                    -Body (U ("Atualizado para a vers\u00e3o do outro PC! Backup local guardado na branch {0}.`nFaz Ctrl + Shift + R no browser." -f $bName)) `
                    -AccentHex $pcAccent `
                    -Buttons @(
                        @{ Label = "Abrir Jogo"; Value = "open_game"; Primary = $false },
                        @{ Label = "OK"; Value = "ok"; Primary = $true }
                    ) `
                    -TimeoutSeconds 5 -DefaultOnTimeout "ok"
                if ($doneAct -eq "open_game") {
                    Open-GameUrl (if (Test-LocalServerUp) { $localUrl } else { $onlineUrl })
                }
            } elseif ($conflictChoice -eq "keep_local") {
                & $git merge -X ours origin/main -m "Resolver conflito mantendo alteracoes de $env:COMPUTERNAME" 2>&1 | Out-Null
                & $git push origin main 2>&1 | Out-Null
                Write-Log "Conflito resolvido: mantida versao deste PC e enviada para o GitHub."
                Show-SyncNotification `
                    -Title (U "\u00c1lbum Experimental \u00b7 Enviado para o GitHub") `
                    -Body (U "Conflito resolvido mantendo a vers\u00e3o de $env:COMPUTERNAME. O outro PC e a vers\u00e3o online v\u00e3o atualizar.") `
                    -AccentHex $pcAccent `
                    -Buttons @(@{ Label = "OK"; Value = "ok"; Primary = $true }) `
                    -TimeoutSeconds 5 -DefaultOnTimeout "ok" | Out-Null
            } else {
                Write-Log "Conflito adiado pelo utilizador — repositorio intacto."
            }
            exit 2
        }

        Write-Log "Recebido com sucesso do GitHub!"

        # Se tambem havia commits locais, envia-os agora que o rebase ficou limpo
        $aheadAfter = [int]((& $git rev-list --count origin/main..HEAD 2>$null) | Select-Object -First 1)
        if ($aheadAfter -gt 0) {
            & $git push origin main 2>&1 | Out-Null
            Write-Log "Tambem enviados $aheadAfter commit(s) locais para o GitHub."
        }

        $doneChoice = Show-SyncNotification `
            -Title (U "\u00c1lbum Experimental \u00b7 Atualizado!") `
            -Body (U ("Recebidas {0} altera\u00e7\u00e3o(\u00f5es) do outro PC sem conflitos.`nFaz Ctrl + Shift + R na aba do jogo para visualizar." -f $behind)) `
            -AccentHex $pcAccent `
            -Buttons @(
                @{ Label = "Abrir Jogo"; Value = "open_game"; Primary = $false },
                @{ Label = "OK"; Value = "ok"; Primary = $true }
            ) `
            -TimeoutSeconds 5 `
            -DefaultOnTimeout "ok" `
            -Sound "info"

        if ($doneChoice -eq "open_game") {
            Open-GameUrl (if (Test-LocalServerUp) { $localUrl } else { $onlineUrl })
        }
        exit 0
    }

    # ========================================================================
    # CENARIO B: NOVIDADES FEITAS NESTE PC PARA ENVIAR AO GITHUB
    # ========================================================================
    if ($dirtyCount -gt 0 -or $ahead -gt 0) {
        $parts = @()
        if ($dirtyCount -gt 0) { $parts += (U ("{0} ficheiro(s) modificado(s)" -f $dirtyCount)) }
        if ($ahead -gt 0) {
            $lastLocal = (& $git log -1 --pretty=format:"%s" 2>$null)
            $parts += (U ("{0} commit(s) prontos ({1})" -f $ahead, $lastLocal))
        }
        $localSummary = ($parts -join "`n")

        $pushChoice = Show-SyncNotification `
            -Title (U "\u00c1lbum Experimental \u00b7 Enviar para o GitHub") `
            -Body (U ("H\u00e1 novidades em $env:COMPUTERNAME prontas para sincronizar:`n{0}" -f $localSummary)) `
            -AccentHex $pcAccent `
            -Buttons @(
                @{ Label = "Enviar Agora"; Value = "push"; Primary = $true },
                @{ Label = "Adiar (5 min)"; Value = "defer"; Primary = $false }
            ) `
            -TimeoutSeconds 5 `
            -DefaultOnTimeout "push" `
            -TimeoutTemplate (U "Envia automaticamente em {0}s (ou clica Adiar)") `
            -Sound "info"

        if ($pushChoice -ne "push") {
            Write-Log "Utilizador adiou envio para o GitHub."
            exit 0
        }

        if ($dirtyCount -gt 0) {
            $ts = Get-Date -Format "yyyy-MM-dd HH:mm"
            Write-Log "Alteracoes locais detetadas — a guardar commit..."
            & $git add -A | Out-Null
            & $git commit -m "Sync automatico ($env:COMPUTERNAME - $ts)" | Out-Null
        }

        $aheadNow = [int]((& $git rev-list --count origin/main..HEAD 2>$null) | Select-Object -First 1)
        if ($aheadNow -gt 0) {
            Write-Log "A enviar $aheadNow commit(s) para o GitHub..."
            $pushOut = & $git push origin main 2>&1
            if ($LASTEXITCODE -ne 0) {
                Write-Log "ERRO no push: $pushOut"
                Show-SyncNotification `
                    -Title (U "\u00c1lbum Experimental \u00b7 Erro ao enviar") `
                    -Body (U "N\u00e3o foi poss\u00edvel enviar para o GitHub agora (verifica a internet). Vai tentar novamente em 5 minutos.") `
                    -AccentHex "#ff4757" `
                    -Buttons @(@{ Label = "OK"; Value = "ok"; Primary = $true }) `
                    -TimeoutSeconds 5 -DefaultOnTimeout "ok" -Sound "warn" | Out-Null
                exit 3
            }
            Write-Log "Enviado com sucesso! Outro PC e GitHub Pages atualizados."

            $sentAct = Show-SyncNotification `
                -Title (U "\u00c1lbum Experimental \u00b7 Publicado no GitHub!") `
                -Body (U ("Enviados {0} commit(s) de $env:COMPUTERNAME.`nO outro PC e a vers\u00e3o online (GitHub Pages) ficam atualizados." -f $aheadNow)) `
                -AccentHex $pcAccent `
                -Buttons @(
                    @{ Label = "Abrir Online"; Value = "open_online"; Primary = $false },
                    @{ Label = "OK"; Value = "ok"; Primary = $true }
                ) `
                -TimeoutSeconds 5 -DefaultOnTimeout "ok" -Sound "info"

            if ($sentAct -eq "open_online") {
                Open-GameUrl $onlineUrl
            }
        }
    }
} finally {
    Remove-Item -Path $lockFile -Force -ErrorAction SilentlyContinue
}
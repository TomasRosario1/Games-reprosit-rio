param(
  [string]$RepoRoot = (Resolve-Path "$PSScriptRoot\..").Path
)

$ErrorActionPreference = "Stop"
$web = Join-Path $RepoRoot "web"
$fail = 0

Write-Output "=== AUDITORIA DE ORCAMENTOS MOBILE — ALBUM EXPERIMENTAL ==="

# 1. Texturas ativas (exclui mapas PBR descartados em Lambert)
Add-Type -AssemblyName System.Drawing
$colorImgs = Get-ChildItem (Join-Path $web "assets\textures") -Recurse -File | Where-Object {
  $_.Extension -match "^\.(png|jpg|jpeg)$" -and $_.Name -notmatch "_normal|_rough|Normal|ORM|Displacement"
}
$activeVram = 0.0
$oversized = @()
$menuCovers = @()
$menuOversized = @()
foreach ($f in $colorImgs) {
  $img = [System.Drawing.Image]::FromFile($f.FullName)
  $w = $img.Width; $h = $img.Height
  $img.Dispose()
  if ($f.Name -ieq "menu_hero_lisboa.jpg" -or $f.Name -ieq "menu_hero_lisboa_wide.jpg") {
    $menuCovers += "$($f.Name) (${w}x${h})"
    if ([Math]::Max($w, $h) -gt 2048) {
      $menuOversized += "$($f.Name) (${w}x${h} > 2048)"
    }
    continue
  }
  $activeVram += ($w * $h * 4 * 1.333) / 1MB
  if ([Math]::Max($w, $h) -gt 512) {
    $oversized += "$($f.Name) (${w}x${h} > 512)"
  }
}
Write-Output ("[MENU 2D] Capas HTML (fora da VRAM 3D): " + ($menuCovers -join ", "))
if ($menuOversized.Count -gt 0) {
  Write-Output ("[FAIL] Capas 2D acima de 2048px: " + ($menuOversized -join ", "))
  $fail++
}
Write-Output ("[TEX] Ativas 3D: {0} ficheiros | VRAM estimada RGBA+Mip: {1:N1} MB" -f ($colorImgs.Count - $menuCovers.Count), $activeVram)
if ($oversized.Count -gt 0) {
  Write-Output ("[FAIL] Texturas 3D acima do limite: " + ($oversized -join ", "))
  $fail++
} else {
  Write-Output "[OK] Todas as texturas 3D ativas respeitam o limite de 512px."
}
if ($activeVram -gt 60.0) {
  Write-Output ("[FAIL] VRAM de texturas ativas ({0:N1} MB) acima do orcamento de 60 MB." -f $activeVram)
  $fail++
}

# 2. Exclusoes obrigatorias no Android build.gradle
$gradle = Get-Content (Join-Path $RepoRoot "android\app\build.gradle") -Raw
$reqExcl = @("assets/maps/*.csv", "mapa-lidar/**", "sandbox/**", "assets/textures/**/*Normal*", "assets/textures/**/*ORM*", "assets/textures/**/*Displacement*", "assets/textures/**/*_normal*", "assets/textures/**/*_rough*")
$missingExcl = $reqExcl | Where-Object { $gradle -notlike "*$_*" }
if ($missingExcl.Count -gt 0 -or $gradle -notmatch 'tasks\.register\("syncWebAssets",\s*Sync\)') {
  Write-Output ("[FAIL] build.gradle sem Sync ou exclusoes: " + ($missingExcl -join ", "))
  $fail++
} else {
  Write-Output "[OK] android/app/build.gradle usa Sync e exclui LiDAR/sandbox/PBR mortos."
}

# 3. Equilibrio de delimitadores em scripts JS (ignora comentarios de linha e de bloco)
$jsFiles = Get-ChildItem (Join-Path $web "shared"), (Join-Path $web "versao-a") -Filter "*.js" -File
$badJs = @()
foreach ($jf in $jsFiles) {
  $c = [System.IO.File]::ReadAllText($jf.FullName)
  $noComments = [regex]::Replace($c, '(?s)/\*.*?\*/', '')
  $noComments = [regex]::Replace($noComments, '(?m)^\s*//.*$', '')
  $noComments = [regex]::Replace($noComments, '"(?:\\.|[^"\\])*"|''(?:\\.|[^''\\])*''', '""')
  $bd = ([regex]::Matches($noComments, '\{')).Count - ([regex]::Matches($noComments, '\}')).Count
  $pd = ([regex]::Matches($noComments, '\(')).Count - ([regex]::Matches($noComments, '\)')).Count
  if ($bd -ne 0 -or $pd -ne 0) { $badJs += "$($jf.Name) (b=$bd, p=$pd)" }
}
if ($badJs.Count -gt 0) {
  Write-Output ("[WARN] Delimitadores em template/regex (rever se editado): " + ($badJs -join ", "))
} else {
  Write-Output ("[OK] {0} scripts JS equilibrados (braces=0, parens=0)." -f $jsFiles.Count)
}

# 4. Relatorio informativo de GLBs e audio
Write-Output "--- GLBs Veiculos ---"
Get-ChildItem (Join-Path $web "assets\vehicles") -File | Sort-Object Length -Descending | ForEach-Object {
  Write-Output ("  {0,-24} {1,6:N1} KB" -f $_.Name, ($_.Length / 1KB))
}
$charFiles = Get-ChildItem (Join-Path $web "assets\characters") -Recurse -Filter "*.glb" -File
$charMB = ($charFiles | Measure-Object Length -Sum).Sum / 1MB
Write-Output ("--- GLBs Personagens (recursivo): {0} ficheiros ({1:N2} MB) ---" -f $charFiles.Count, $charMB)
$audioFiles = Get-ChildItem (Join-Path $web "musicas") -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -match "^\.(mp3|m4a|ogg|wav)$" }
$audioMB = ($audioFiles | Measure-Object Length -Sum).Sum / 1MB
Write-Output ("--- Audio (musicas/): {0} ficheiros ({1:N2} MB) ---" -f $audioFiles.Count, $audioMB)

if ($fail -gt 0) {
  Write-Output "=== RESULTADO: FALHOU ($fail problema(s)) ==="
  exit 1
}
Write-Output "=== RESULTADO: OK (0 falhas) ==="
exit 0

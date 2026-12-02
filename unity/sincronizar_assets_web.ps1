# ============================================================================
# SINCRONIZAR ASSETS PARTILHADOS: web/ -> unity/ (Fonte Unica de Verdade!)
# Copia modelos .glb/.gltf, texturas PBR, fontes, mapa OSM e musicas de web/
# para a pasta local da Unity sem duplicar ficheiros binarios no GitHub.
# ============================================================================
$ErrorActionPreference = "Stop"

$unityRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot  = Split-Path -Parent $unityRoot
$webAssets = Join-Path $repoRoot "web\assets"
$webMusic  = Join-Path $repoRoot "web\musicas"

$dstImported = Join-Path $unityRoot "Assets\ImportedWebAssets"
$dstStream   = Join-Path $unityRoot "Assets\StreamingAssets\web_sync"

Write-Host "============================================================"
Write-Host "  ALBUM EXPERIMENTAL — Sincronizar Assets Web -> Unity"
Write-Host "============================================================"

New-Item -ItemType Directory -Force -Path $dstImported | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $dstStream "assets\maps") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $dstStream "assets\textures") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $dstStream "musicas") | Out-Null

if (Test-Path $webAssets) {
    Write-Host "[1/3] A espelhar web/assets -> unity/Assets/ImportedWebAssets..."
    & robocopy $webAssets $dstImported /MIR /NFL /NDL /NJH /NJS /NC /NS | Out-Null
}

$osmSrc = Join-Path $webAssets "maps\pink_street_osm.json"
if (Test-Path $osmSrc) {
    Copy-Item $osmSrc (Join-Path $dstStream "assets\maps\pink_street_osm.json") -Force
}
$fistSrc = Join-Path $webAssets "textures\hud_punho.png"
if (Test-Path $fistSrc) {
    Copy-Item $fistSrc (Join-Path $dstStream "assets\textures\hud_punho.png") -Force
}

if (Test-Path $webMusic) {
    Write-Host "[2/3] A espelhar web/musicas -> unity/Assets/StreamingAssets/web_sync/musicas..."
    & robocopy $webMusic (Join-Path $dstStream "musicas") /MIR /NFL /NDL /NJH /NJS /NC /NS | Out-Null
}

# Criar pastas de animacoes (Base = Asset Store/Mixamo, Custom = 6 videos gravados)
New-Item -ItemType Directory -Force -Path (Join-Path $unityRoot "Assets\Animations\Base") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $unityRoot "Assets\Animations\Custom") | Out-Null

Write-Host "[3/3] Concluido! Todos os modelos 3D, texturas, mapa OSM e musicas prontos na Unity."

param(
  [string]$RepoRoot = (Resolve-Path "$PSScriptRoot\..").Path
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $RepoRoot "web\assets\textures\ps2"
if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null
}

# JPEG codec (quality 90)
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]90)

function Save-Jpg([System.Drawing.Bitmap]$bmp, [string]$name) {
  $path = Join-Path $outDir $name
  $bmp.Save($path, $jpegCodec, $encParams)
  $bmp.Dispose()
  Write-Host "[OK] $name"
}

function New-Rng([int]$seed) {
  return New-Object System.Random($seed)
}

function Clamp255([double]$v) {
  if ($v -lt 0) { return 0 }
  if ($v -gt 255) { return 255 }
  return [int][Math]::Round($v)
}

function Add-TileNoise([System.Drawing.Graphics]$g, [int]$size, [System.Random]$rng, [int]$count, [int]$minS, [int]$maxS, [int]$darkA, [int]$lightA) {
  $db = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($darkA, 18, 18, 18))
  $lb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($lightA, 255, 255, 255))
  for ($i = 0; $i -lt $count; $i++) {
    $x = $rng.Next(0, $size)
    $y = $rng.Next(0, $size)
    $w = $rng.Next($minS, $maxS + 1)
    $h = $rng.Next($minS, $maxS + 1)
    $br = if ($rng.NextDouble() -gt 0.5) { $lb } else { $db }
    $g.FillRectangle($br, $x, $y, $w, $h)
  }
  $db.Dispose(); $lb.Dispose()
}

# 1. ps2_bridge_steel.jpg (512x512) - Staggered riveted steel plates
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 101
  $g.Clear([System.Drawing.Color]::FromArgb(196, 196, 196))
  $hi = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(58, 255, 255, 255))
  $lo = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(92, 0, 0, 0))
  $seam = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(165, 16, 16, 16), 3)
  $rivD = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(128, 12, 12, 12))
  $rivL = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(100, 255, 255, 255))
  for ($row = 0; $row -lt 4; $row++) {
    $y = $row * 128; $off = ($row % 2) * 128
    for ($col = -1; $col -lt 3; $col++) {
      $x = $col * 256 + $off
      $v = Clamp255 (188 + ($rng.NextDouble() - 0.5) * 32)
      $pb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($v, $v, $v))
      $g.FillRectangle($pb, $x + 3, $y + 3, 250, 122); $pb.Dispose()
      $g.FillRectangle($hi, $x + 3, $y + 3, 250, 8)
      $g.FillRectangle($lo, $x + 3, $y + 116, 250, 10)
      $g.DrawRectangle($seam, $x + 2, $y + 2, 252, 124)
      for ($rx = $x + 20; $rx -lt $x + 244; $rx += 34) {
        $g.FillRectangle($rivD, $rx, $y + 14, 7, 7)
        $g.FillRectangle($rivD, $rx, $y + 104, 7, 7)
        $g.FillRectangle($rivL, $rx - 2, $y + 12, 4, 4)
        $g.FillRectangle($rivL, $rx - 2, $y + 102, 4, 4)
      }
    }
  }
  Add-TileNoise $g $S $rng 1200 2 14 34 22
  for ($i = 0; $i -lt 34; $i++) {
    $sx = $rng.Next(0, $S); $sw = $rng.Next(3, 10); $sa = $rng.Next(20, 52)
    $sb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($sa, 24, 16, 14))
    $g.FillRectangle($sb, $sx, 0, $sw, $S); $sb.Dispose()
  }
  $hi.Dispose(); $lo.Dispose(); $seam.Dispose(); $rivD.Dispose(); $rivL.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_bridge_steel.jpg"
}

# 2. ps2_bridge_truss.jpg (512x512) - High-contrast railway X-truss girder
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(26, 26, 26))
  $beamPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(218, 218, 218), 36)
  $outPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(170, 20, 20, 20), 6)
  $hiPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 255, 255, 255), 5)
  $postB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(202, 202, 202))
  $chordB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 220, 220))
  $aoB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(100, 0, 0, 0))
  $rivB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(140, 14, 14, 14))
  $bw = 256
  for ($b = 0; $b -lt 2; $b++) {
    $bx = $b * $bw
    $g.DrawLine($beamPen, $bx + 18, 36, $bx + $bw - 18, $S - 36)
    $g.DrawLine($beamPen, $bx + $bw - 18, 36, $bx + 18, $S - 36)
    $g.DrawLine($outPen, $bx + 18, 36, $bx + $bw - 18, $S - 36)
    $g.DrawLine($outPen, $bx + $bw - 18, 36, $bx + 18, $S - 36)
    $g.DrawLine($hiPen, $bx + 12, 30, $bx + $bw - 24, $S - 42)
    $g.FillRectangle($postB, $bx, 0, 34, $S)
    $g.FillRectangle($aoB, $bx + 26, 0, 8, $S)
  }
  $g.FillRectangle($chordB, 0, 0, $S, 50)
  $g.FillRectangle($chordB, 0, $S - 50, $S, 50)
  $g.FillRectangle($aoB, 0, 42, $S, 12)
  $g.FillRectangle($aoB, 0, $S - 54, $S, 12)
  for ($rx = 18; $rx -lt $S; $rx += 34) {
    $g.FillRectangle($rivB, $rx, 14, 8, 8)
    $g.FillRectangle($rivB, $rx, $S - 22, 8, 8)
  }
  $beamPen.Dispose(); $outPen.Dispose(); $hiPen.Dispose(); $postB.Dispose(); $chordB.Dispose(); $aoB.Dispose(); $rivB.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_bridge_truss.jpg"
}

# 3. ps2_concrete_weathered.jpg (512x512) - Formwork concrete + damp streaks
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 202
  $g.Clear([System.Drawing.Color]::FromArgb(192, 192, 192))
  Add-TileNoise $g $S $rng 2200 3 22 30 24
  $jDark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(95, 16, 16, 16))
  $jLite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 255, 255, 255))
  $hole = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(150, 20, 20, 20))
  for ($y = 0; $y -lt $S; $y += 128) {
    $g.FillRectangle($jDark, 0, $y, $S, 6)
    $g.FillRectangle($jLite, 0, $y + 6, $S, 4)
    for ($x = 64; $x -lt $S; $x += 128) {
      $g.FillEllipse($hole, $x - 6, $y + 58, 12, 12)
    }
  }
  for ($x = 0; $x -lt $S; $x += 256) { $g.FillRectangle($jDark, $x, 0, 5, $S) }
  for ($x = 0; $x -lt $S; $x += 28) {
    $h = $rng.Next(90, 320); $w = $rng.Next(14, 34); $a = $rng.Next(36, 92)
    $rect = New-Object System.Drawing.Rectangle($x, 0, $w, $h)
    $lg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb($a, 16, 16, 16), [System.Drawing.Color]::FromArgb(0, 16, 16, 16), [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
    $g.FillRectangle($lg, $rect); $lg.Dispose()
  }
  $botR = New-Object System.Drawing.Rectangle(0, 320, $S, 192)
  $botG = New-Object System.Drawing.Drawing2D.LinearGradientBrush($botR, [System.Drawing.Color]::FromArgb(0, 16, 16, 16), [System.Drawing.Color]::FromArgb(85, 16, 16, 16), [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
  $g.FillRectangle($botG, $botR); $botG.Dispose()
  $jDark.Dispose(); $jLite.Dispose(); $hole.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_concrete_weathered.jpg"
}

# 4. ps2_asphalt_worn.jpg (512x512) - Grainy worn PS2 asphalt
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 303
  $g.Clear([System.Drawing.Color]::FromArgb(164, 164, 164))
  Add-TileNoise $g $S $rng 6200 1 5 64 48
  Add-TileNoise $g $S $rng 450 8 30 28 18
  $tire = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(44, 14, 14, 14))
  $g.FillRectangle($tire, 96, 0, 74, $S)
  $g.FillRectangle($tire, 336, 0, 74, $S)
  $tire.Dispose()
  $crack = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(135, 10, 10, 10), 2.5)
  for ($c = 0; $c -lt 6; $c++) {
    $cx = $rng.Next(0, $S); $cy = $rng.Next(0, $S)
    for ($st = 0; $st -lt 8; $st++) {
      $nx = $cx + $rng.Next(-38, 39); $ny = $cy + $rng.Next(20, 56)
      $g.DrawLine($crack, $cx, $cy, $nx, $ny)
      $cx = $nx; $cy = $ny
    }
  }
  $patchB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(46, 20, 20, 20))
  $patchP = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(80, 10, 10, 10), 2)
  $g.FillRectangle($patchB, 56, 224, 136, 98); $g.DrawRectangle($patchP, 56, 224, 136, 98)
  $patchB.Dispose(); $patchP.Dispose(); $crack.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_asphalt_worn.jpg"
}

# 5. ps2_boardwalk_planks.jpg (512x512) - 8 weathered quay planks
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 404
  $ph = 64
  $gap = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(190, 0, 0, 0))
  $hi = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(56, 255, 255, 255))
  $nail = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(165, 14, 14, 14))
  for ($row = 0; $row -lt 8; $row++) {
    $y = $row * $ph
    $tone = Clamp255 (184 + ($rng.NextDouble() - 0.5) * 44)
    $pb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($tone, $tone, $tone))
    $g.FillRectangle($pb, 0, $y, $S, $ph); $pb.Dispose()
    for ($gy = $y + 6; $gy -lt $y + $ph - 6; $gy += 6) {
      $ga = $rng.Next(20, 56)
      $gb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($ga, 18, 14, 10))
      $g.FillRectangle($gb, 0, $gy, $S, 3); $gb.Dispose()
    }
    $jx = ($row * 179 + 84) % $S
    $g.FillRectangle($gap, $jx, $y, 5, $ph)
    $g.FillRectangle($nail, (($jx + 18) % $S), $y + 15, 6, 6)
    $g.FillRectangle($nail, (($jx + 18) % $S), $y + $ph - 21, 6, 6)
    $g.FillRectangle($nail, (($jx - 24 + $S) % $S), $y + 15, 6, 6)
    $g.FillRectangle($nail, (($jx - 24 + $S) % $S), $y + $ph - 21, 6, 6)
    $g.FillRectangle($gap, 0, $y, $S, 6)
    $g.FillRectangle($hi, 0, $y + 6, $S, 3)
  }
  $gap.Dispose(); $hi.Dispose(); $nail.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_boardwalk_planks.jpg"
}

# 6. ps2_lisbon_plaster.jpg (512x512) - Painterly neutral Lisbon stucco
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 505
  $g.Clear([System.Drawing.Color]::FromArgb(208, 208, 208))
  for ($i = 0; $i -lt 110; $i++) {
    $x = $rng.Next(-40, $S); $y = $rng.Next(-40, $S); $r = $rng.Next(40, 118)
    $b = if ($rng.NextDouble() -gt 0.5) {
      New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 255, 255, 255))
    } else {
      New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(24, 34, 32, 30))
    }
    $g.FillEllipse($b, $x, $y, $r, $r); $b.Dispose()
  }
  Add-TileNoise $g $S $rng 1600 2 8 20 18
  $botR = New-Object System.Drawing.Rectangle(0, 310, $S, 202)
  $botG = New-Object System.Drawing.Drawing2D.LinearGradientBrush($botR, [System.Drawing.Color]::FromArgb(0, 20, 20, 20), [System.Drawing.Color]::FromArgb(78, 20, 20, 20), [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
  $g.FillRectangle($botG, $botR); $botG.Dispose()
  $topR = New-Object System.Drawing.Rectangle(0, 0, $S, 84)
  $topG = New-Object System.Drawing.Drawing2D.LinearGradientBrush($topR, [System.Drawing.Color]::FromArgb(48, 16, 16, 16), [System.Drawing.Color]::FromArgb(0, 16, 16, 16), [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
  $g.FillRectangle($topG, $topR); $topG.Dispose()
  $g.Dispose()
  Save-Jpg $bmp "ps2_lisbon_plaster.jpg"
}

# 7. ps2_azulejo_pombalino.jpg (512x512) - 4x4 geometric Pombalino tiles
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(234, 234, 234))
  $ts = 128
  $tileB = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 240, 240))
  $d1 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(182, 58, 58, 58))
  $d2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(238, 238, 238))
  $dot = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(158, 66, 66, 66))
  $cor = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(142, 62, 62, 62))
  $grout = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(140, 28, 28, 28), 4)
  for ($ty = 0; $ty -lt 4; $ty++) {
    for ($tx = 0; $tx -lt 4; $tx++) {
      $x = $tx * $ts; $y = $ty * $ts; $cx = $x + 64; $cy = $y + 64
      $g.FillRectangle($tileB, $x + 3, $y + 3, $ts - 6, $ts - 6)
      $p1 = @([System.Drawing.Point]::new($cx, $y + 20), [System.Drawing.Point]::new($x + $ts - 20, $cy), [System.Drawing.Point]::new($cx, $y + $ts - 20), [System.Drawing.Point]::new($x + 20, $cy))
      $p2 = @([System.Drawing.Point]::new($cx, $y + 40), [System.Drawing.Point]::new($x + $ts - 40, $cy), [System.Drawing.Point]::new($cx, $y + $ts - 40), [System.Drawing.Point]::new($x + 40, $cy))
      $g.FillPolygon($d1, $p1); $g.FillPolygon($d2, $p2)
      $g.FillEllipse($dot, $cx - 16, $cy - 16, 32, 32)
      $g.FillRectangle($cor, $x + 8, $y + 8, 20, 20)
      $g.FillRectangle($cor, $x + $ts - 28, $y + 8, 20, 20)
      $g.FillRectangle($cor, $x + 8, $y + $ts - 28, 20, 20)
      $g.FillRectangle($cor, $x + $ts - 28, $y + $ts - 28, 20, 20)
      $g.DrawRectangle($grout, $x + 2, $y + 2, $ts - 4, $ts - 4)
    }
  }
  $tileB.Dispose(); $d1.Dispose(); $d2.Dispose(); $dot.Dispose(); $cor.Dispose(); $grout.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_azulejo_pombalino.jpg"
}

# 8. ps2_stone_masonry.jpg (512x512) - Ashlar Lisbon limestone blocks
& {
  $S = 512; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 606
  $g.Clear([System.Drawing.Color]::FromArgb(92, 92, 92))
  $hi = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(66, 255, 255, 255))
  $lo = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(88, 0, 0, 0))
  $bh = 128
  for ($r = 0; $r -lt 4; $r++) {
    $y = $r * $bh
    $cols = if ($r % 2 -eq 0) { @(0, 172, 348, 512) } else { @(0, 88, 272, 424, 512) }
    for ($c = 0; $c -lt $cols.Length - 1; $c++) {
      $x = $cols[$c]; $w = $cols[$c + 1] - $x
      $v = Clamp255 (188 + ($rng.NextDouble() - 0.5) * 44)
      $sb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($v, $v, $v))
      $g.FillRectangle($sb, $x + 5, $y + 5, $w - 10, $bh - 10); $sb.Dispose()
      $g.FillRectangle($hi, $x + 5, $y + 5, $w - 10, 8)
      $g.FillRectangle($lo, $x + 5, $y + $bh - 16, $w - 10, 10)
    }
  }
  Add-TileNoise $g $S $rng 1400 2 10 34 26
  $hi.Dispose(); $lo.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_stone_masonry.jpg"
}

# 9. ps2_metal_painted.jpg (256x256) - Brushed painted metal panel
& {
  $S = 256; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 707
  $g.Clear([System.Drawing.Color]::FromArgb(196, 196, 196))
  for ($y = 0; $y -lt $S; $y += 2) {
    $b = if ($rng.NextDouble() -gt 0.5) {
      New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(24, 255, 255, 255))
    } else {
      New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(26, 20, 20, 20))
    }
    $g.FillRectangle($b, 0, $y, $S, 1); $b.Dispose()
  }
  $rect = New-Object System.Drawing.Rectangle(0, 0, $S, $S)
  $lg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(44, 255, 255, 255), [System.Drawing.Color]::FromArgb(56, 0, 0, 0), [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal)
  $g.FillRectangle($lg, $rect); $lg.Dispose()
  $seam = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 16, 16, 16), 2)
  $g.DrawRectangle($seam, 4, 4, $S - 8, $S - 8); $seam.Dispose()
  $riv = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(125, 15, 15, 15))
  foreach ($pt in @(@(14,14),@(238,14),@(14,238),@(238,238))) { $g.FillRectangle($riv, $pt[0], $pt[1], 4, 4) }
  $riv.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_metal_painted.jpg"
}

# 10. ps2_wood_furniture.jpg (256x256) - Varnished PS2 wood grain
& {
  $S = 256; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $rng = New-Rng 808
  $g.Clear([System.Drawing.Color]::FromArgb(198, 198, 198))
  for ($y = 0; $y -lt $S; $y += 2) {
    $wv = ([Math]::Sin($y * 0.14) * 0.5 + 0.5)
    $a = [int](20 + $wv * 42)
    $b = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($a, 28, 18, 12))
    $g.FillRectangle($b, 0, $y, $S, 2); $b.Dispose()
  }
  for ($i = 0; $i -lt 16; $i++) {
    $y0 = $i * 16 + $rng.Next(0, 6)
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(72, 22, 14, 10), [float](1.4 + $rng.NextDouble() * 1.8))
    $pts = New-Object System.Collections.Generic.List[System.Drawing.PointF]
    for ($x = 0; $x -le $S; $x += 16) {
      $yy = [float]($y0 + [Math]::Sin($x * 0.04 + $i) * 5.0)
      $pts.Add([System.Drawing.PointF]::new([float]$x, $yy))
    }
    $g.DrawLines($pen, $pts.ToArray()); $pen.Dispose()
  }
  $gloss = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 255, 255, 255))
  $g.FillRectangle($gloss, 0, 48, $S, 32); $gloss.Dispose()
  $g.Dispose()
  Save-Jpg $bmp "ps2_wood_furniture.jpg"
}

# 11. ps2_office_carpet.jpg (256x256) - 2x2 modular office carpet tiles
& {
  $S = 256; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 909
  $g.Clear([System.Drawing.Color]::FromArgb(176, 176, 176))
  Add-TileNoise $g $S $rng 2800 1 2 56 36
  $lt = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(18, 255, 255, 255))
  $dk = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 0, 0, 0))
  $seam = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(84, 0, 0, 0), 2)
  for ($ty = 0; $ty -lt 2; $ty++) {
    for ($tx = 0; $tx -lt 2; $tx++) {
      $br = if (($tx + $ty) % 2 -eq 0) { $lt } else { $dk }
      $g.FillRectangle($br, $tx * 128, $ty * 128, 128, 128)
      $g.DrawRectangle($seam, $tx * 128, $ty * 128, 128, 128)
    }
  }
  $lt.Dispose(); $dk.Dispose(); $seam.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_office_carpet.jpg"
}

# 12. ps2_ceiling_tiles.jpg (256x256) - 4x4 acoustic ceiling tiles
& {
  $S = 256; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 1010
  $g.Clear([System.Drawing.Color]::FromArgb(212, 212, 212))
  Add-TileNoise $g $S $rng 850 1 3 26 20
  $pD = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(118, 28, 28, 28), 3)
  $pL = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(72, 255, 255, 255), 1.5)
  for ($y = 0; $y -lt $S; $y += 64) {
    for ($x = 0; $x -lt $S; $x += 64) {
      $g.DrawRectangle($pD, $x + 1, $y + 1, 62, 62)
      $g.DrawRectangle($pL, $x + 4, $y + 4, 56, 56)
    }
  }
  $pD.Dispose(); $pL.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_ceiling_tiles.jpg"
}

# 13. ps2_fabric_upholstery.jpg (256x256) - Woven + tufted diamond fabric
& {
  $S = 256; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::FromArgb(188, 188, 188))
  $dk = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(36, 0, 0, 0))
  $lt = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 255, 255, 255))
  for ($i = 0; $i -lt $S; $i += 8) {
    $g.FillRectangle($dk, $i, 0, 3, $S)
    $g.FillRectangle($dk, 0, $i, $S, 3)
    $g.FillRectangle($lt, $i + 4, 0, 2, $S)
  }
  $seam = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(66, 10, 10, 10), 2)
  for ($y = 0; $y -le $S; $y += 64) {
    for ($x = 0; $x -le $S; $x += 64) {
      $pts = @([System.Drawing.Point]::new($x + 32, $y), [System.Drawing.Point]::new($x + 64, $y + 32), [System.Drawing.Point]::new($x + 32, $y + 64), [System.Drawing.Point]::new($x, $y + 32))
      $g.DrawPolygon($seam, $pts)
    }
  }
  $dk.Dispose(); $lt.Dispose(); $seam.Dispose(); $g.Dispose()
  Save-Jpg $bmp "ps2_fabric_upholstery.jpg"
}

# 14. ps2_ceramic_gloss.jpg (256x256) - Glazed enamel / ceramic / clean plastic
& {
  $S = 256; $bmp = New-Object System.Drawing.Bitmap($S, $S); $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rng = New-Rng 1212
  $g.Clear([System.Drawing.Color]::FromArgb(218, 218, 218))
  $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
  $gp.AddEllipse(-30, -40, 320, 320)
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush($gp)
  $pgb.CenterPoint = [System.Drawing.PointF]::new(90, 76)
  $pgb.CenterColor = [System.Drawing.Color]::FromArgb(72, 255, 255, 255)
  $pgb.SurroundColors = @([System.Drawing.Color]::FromArgb(52, 30, 36, 46))
  $g.FillRectangle($pgb, 0, 0, $S, $S)
  $pgb.Dispose(); $gp.Dispose()
  Add-TileNoise $g $S $rng 220 2 5 12 16
  $p = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(40, 38, 38, 38), 2)
  $g.DrawRectangle($p, 2, 2, $S - 4, $S - 4); $p.Dispose()
  $g.Dispose()
  Save-Jpg $bmp "ps2_ceramic_gloss.jpg"
}

$encParams.Dispose()
Write-Host "=== 14 texturas PS2 geradas em $outDir ==="

Add-Type -AssemblyName System.Drawing

$resDir = Join-Path $PSScriptRoot "..\android\app\src\main\res"

function Draw-NoxEmblem {
  param(
    [System.Drawing.Graphics]$g,
    [float]$x,
    [float]$y,
    [float]$size
  )
  $s = $size / 64.0
  # Left crimson wing
  $wingBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(190, 225, 29, 72))
  $wingPts = @(
    (New-Object System.Drawing.PointF(($x + 14 * $s), ($y + 19 * $s))),
    (New-Object System.Drawing.PointF(($x + 24 * $s), ($y + 32 * $s))),
    (New-Object System.Drawing.PointF(($x + 14 * $s), ($y + 45 * $s)))
  )
  $g.FillPolygon($wingBrush, $wingPts)
  $wingBrush.Dispose()

  # Central crimson play-blade with gradient
  $gradRect = New-Object System.Drawing.RectangleF(($x + 20 * $s), ($y + 14 * $s), (30 * $s), (36 * $s))
  $bladeBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $gradRect,
    [System.Drawing.Color]::FromArgb(255, 255, 94, 108),
    [System.Drawing.Color]::FromArgb(255, 225, 29, 72),
    45.0
  )
  $bladePts = @(
    (New-Object System.Drawing.PointF(($x + 21 * $s), ($y + 15 * $s))),
    (New-Object System.Drawing.PointF(($x + 49 * $s), ($y + 32 * $s))),
    (New-Object System.Drawing.PointF(($x + 21 * $s), ($y + 49 * $s))),
    (New-Object System.Drawing.PointF(($x + 27.5 * $s), ($y + 32 * $s)))
  )
  $g.FillPolygon($bladeBrush, $bladePts)
  $bladeBrush.Dispose()

  # Gold spark dot
  $goldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 245, 158, 11))
  $r = 4.5 * $s
  $g.FillEllipse($goldBrush, ($x + 50 * $s - $r), ($y + 16 * $s - $r), (2 * $r), (2 * $r))
  $goldBrush.Dispose()
}

function Save-IconPng {
  param([string]$outPath, [int]$px, [bool]$roundMask, [bool]$foregroundOnly)
  $bmp = New-Object System.Drawing.Bitmap($px, $px, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  if ($foregroundOnly) {
    $g.Clear([System.Drawing.Color]::Transparent)
    $pad = $px * 0.20
    Draw-NoxEmblem -g $g -x $pad -y $pad -size ($px - 2 * $pad)
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 18, 21, 30))
    if ($roundMask) {
      $g.FillEllipse($bgBrush, 0, 0, $px - 1, $px - 1)
    } else {
      $path = New-Object System.Drawing.Drawing2D.GraphicsPath
      $rad = [float]($px * 0.22)
      $d = $rad * 2
      $path.AddArc(0, 0, $d, $d, 180, 90)
      $path.AddArc($px - $d, 0, $d, $d, 270, 90)
      $path.AddArc($px - $d, $px - $d, $d, $d, 0, 90)
      $path.AddArc(0, $px - $d, $d, $d, 90, 90)
      $path.CloseFigure()
      $g.FillPath($bgBrush, $path)
      $path.Dispose()
    }
    $bgBrush.Dispose()
    Draw-NoxEmblem -g $g -x 0 -y 0 -size $px
  }

  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

function Save-SplashPng {
  param([string]$outPath, [int]$w, [int]$h)
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::FromArgb(255, 13, 15, 20))

  $minSide = [Math]::Min($w, $h)
  $emblemSize = [float]($minSide * 0.30)
  $ex = ($w - $emblemSize) / 2.0
  $ey = ($h - $emblemSize) / 2.0 - ($emblemSize * 0.18)

  # Dark rounded emblem badge
  $badgeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 24, 28, 38))
  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 44, 50, 66), [Math]::Max(2.0, $emblemSize * 0.025))
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $rad = $emblemSize * 0.25
  $d = $rad * 2
  $path.AddArc($ex, $ey, $d, $d, 180, 90)
  $path.AddArc($ex + $emblemSize - $d, $ey, $d, $d, 270, 90)
  $path.AddArc($ex + $emblemSize - $d, $ey + $emblemSize - $d, $d, $d, 0, 90)
  $path.AddArc($ex, $ey + $emblemSize - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  $g.FillPath($badgeBrush, $path)
  $g.DrawPath($pen, $path)
  $badgeBrush.Dispose()
  $pen.Dispose()
  $path.Dispose()

  Draw-NoxEmblem -g $g -x $ex -y $ey -size $emblemSize

  # Crisp NiniAnimeNox wordmark below emblem
  $fontSize = [float]([Math]::Max(16, $minSide * 0.072))
  $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 245, 246, 250))
  $ty = $ey + $emblemSize + ($emblemSize * 0.22)
  $g.DrawString("NiniAnimeNox", $font, $textBrush, ($w / 2.0), $ty, $sf)
  $font.Dispose()
  $textBrush.Dispose()
  $sf.Dispose()

  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

# Render all mipmap launcher icons
$densities = @{
  "mipmap-mdpi"    = @{ icon = 48;  fg = 108 }
  "mipmap-hdpi"    = @{ icon = 72;  fg = 162 }
  "mipmap-xhdpi"   = @{ icon = 96;  fg = 216 }
  "mipmap-xxhdpi"  = @{ icon = 144; fg = 324 }
  "mipmap-xxxhdpi" = @{ icon = 192; fg = 432 }
}

foreach ($entry in $densities.GetEnumerator()) {
  $dir = Join-Path $resDir $entry.Key
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Save-IconPng -outPath (Join-Path $dir "ic_launcher.png") -px $entry.Value.icon -roundMask $false -foregroundOnly $false
  Save-IconPng -outPath (Join-Path $dir "ic_launcher_round.png") -px $entry.Value.icon -roundMask $true -foregroundOnly $false
  Save-IconPng -outPath (Join-Path $dir "ic_launcher_foreground.png") -px $entry.Value.fg -roundMask $false -foregroundOnly $true
}

# Replace all Capacitor splash PNGs with NiniAnimeNox Obsidian splash
$splashes = @(
  @{ rel = "drawable\splash.png"; w = 720; h = 1280 },
  @{ rel = "drawable-port-mdpi\splash.png"; w = 320; h = 480 },
  @{ rel = "drawable-port-hdpi\splash.png"; w = 480; h = 800 },
  @{ rel = "drawable-port-xhdpi\splash.png"; w = 720; h = 1280 },
  @{ rel = "drawable-port-xxhdpi\splash.png"; w = 960; h = 1600 },
  @{ rel = "drawable-port-xxxhdpi\splash.png"; w = 1280; h = 1920 },
  @{ rel = "drawable-land-mdpi\splash.png"; w = 480; h = 320 },
  @{ rel = "drawable-land-hdpi\splash.png"; w = 800; h = 480 },
  @{ rel = "drawable-land-xhdpi\splash.png"; w = 1280; h = 720 },
  @{ rel = "drawable-land-xxhdpi\splash.png"; w = 1600; h = 960 },
  @{ rel = "drawable-land-xxxhdpi\splash.png"; w = 1920; h = 1280 }
)

foreach ($sp in $splashes) {
  $p = Join-Path $resDir $sp.rel
  $d = Split-Path $p -Parent
  New-Item -ItemType Directory -Force -Path $d | Out-Null
  Save-SplashPng -outPath $p -w $sp.w -h $sp.h
}

Write-Host "Generated all NiniAnimeNox Android icons and splash screens cleanly!"

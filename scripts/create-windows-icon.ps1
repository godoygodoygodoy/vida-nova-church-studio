$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$source = Join-Path $PSScriptRoot "..\assets\branding\vncs.png"
$target = Join-Path $PSScriptRoot "..\assets\branding\vncs.ico"
$bitmap = [System.Drawing.Bitmap]::FromFile((Resolve-Path $source))
try {
  $size = 256
  $square = New-Object System.Drawing.Bitmap($size, $size)
  try {
    $graphics = [System.Drawing.Graphics]::FromImage($square)
    try {
      $graphics.Clear([System.Drawing.Color]::Transparent)
      $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $scale = [Math]::Min($size / $bitmap.Width, $size / $bitmap.Height)
      $width = [int]($bitmap.Width * $scale)
      $height = [int]($bitmap.Height * $scale)
      $x = [int](($size - $width) / 2)
      $y = [int](($size - $height) / 2)
      $graphics.DrawImage($bitmap, $x, $y, $width, $height)
    } finally { $graphics.Dispose() }
    $handle = $square.GetHicon()
    try {
      $icon = [System.Drawing.Icon]::FromHandle($handle)
      $stream = [System.IO.File]::Create((Join-Path (Get-Location) $target))
      try { $icon.Save($stream) } finally { $stream.Dispose(); $icon.Dispose() }
    } finally {
      Add-Type -Name NativeMethods -Namespace VNCS -MemberDefinition '[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool DestroyIcon(IntPtr handle);'
      [VNCS.NativeMethods]::DestroyIcon($handle) | Out-Null
    }
  } finally { $square.Dispose() }
} finally { $bitmap.Dispose() }

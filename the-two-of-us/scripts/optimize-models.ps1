param(
  [string]$SourceDirectory = "public/models",
  [string]$OutputDirectory = "public/models-optimized",
  [int]$TextureQuality = 82
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command "gltf-transform" -ErrorAction SilentlyContinue)) {
  throw "glTF Transform CLI is missing. Install it with: npm install --global @gltf-transform/cli"
}

$source = (Resolve-Path $SourceDirectory).Path
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$files = Get-ChildItem -Path $source -Filter "*.glb" -File -Recurse
if ($files.Count -eq 0) { throw "No GLB files found in $source" }

$report = Join-Path $OutputDirectory "optimization-report.txt"
"Asset optimization report - $(Get-Date -Format o)" | Set-Content $report
"Originals are not modified. Review visual quality and file sizes before swapping assets." | Add-Content $report

foreach ($file in $files) {
  $relative = [System.IO.Path]::GetRelativePath($source, $file.FullName)
  $target = Join-Path $OutputDirectory $relative
  $targetFolder = Split-Path $target -Parent
  New-Item -ItemType Directory -Force -Path $targetFolder | Out-Null
  $temp = Join-Path $env:TEMP ("two-of-us-" + [guid]::NewGuid().ToString("N") + ".glb")

  try {
    "Processing $relative" | Tee-Object -FilePath $report -Append
    gltf-transform meshopt $file.FullName $temp --level medium
    if ($LASTEXITCODE -ne 0) { throw "Meshopt compression failed for $relative" }

    gltf-transform webp $temp $target --quality $TextureQuality --effort 4
    if ($LASTEXITCODE -ne 0) { throw "WebP texture compression failed for $relative" }

    $before = (Get-Item $file.FullName).Length
    $after = (Get-Item $target).Length
    $saved = if ($before -gt 0) { [math]::Round((1 - ($after / $before)) * 100, 1) } else { 0 }
    "  Original: $([math]::Round($before / 1MB, 2)) MB | Optimized: $([math]::Round($after / 1MB, 2)) MB | Change: $saved%" | Add-Content $report
    gltf-transform inspect $target 2>&1 | Out-String | Add-Content $report
  }
  finally {
    if (Test-Path $temp) { Remove-Item $temp -Force }
  }
}

Write-Host "Optimization complete. Review $report and compare the optimized GLBs in the browser before replacing any originals." -ForegroundColor Green
Write-Host "Original assets remain unchanged in $source."

$ErrorActionPreference = "Stop"
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$targetDir = Join-Path $project "server\data"
$target = Join-Path $targetDir "organism_memory.sqlite"
if (Test-Path -LiteralPath $target) { exit 0 }
$parent = Split-Path -Parent $project
$candidate = Get-ChildItem -LiteralPath $parent -Filter "organism_memory.sqlite" -File -Recurse -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -ne $target -and $_.Length -gt 0 } |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1
if (-not $candidate) { Write-Host "No se encontro memoria anterior; se iniciara una memoria nueva." -ForegroundColor Yellow; exit 0 }
New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
Copy-Item -LiteralPath $candidate.FullName -Destination $target
Write-Host "Memoria de aprendizaje recuperada desde $($candidate.DirectoryName)." -ForegroundColor Green

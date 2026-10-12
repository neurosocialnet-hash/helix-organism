param([string]$Source = "")
$ErrorActionPreference = "Stop"
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$targetDir = Join-Path $project "server\data"
$target = Join-Path $targetDir "connectome_783.sqlite"

if (Test-Path -LiteralPath $target) {
  Write-Host "El conectoma ya esta disponible en V8.7." -ForegroundColor Green
  exit 0
}

$candidate = $null
$explicit = if ($Source) { $Source } elseif ($env:CONNECTOME_SOURCE) { $env:CONNECTOME_SOURCE } else { "" }
if ($explicit) {
  if (-not (Test-Path -LiteralPath $explicit -PathType Leaf)) { throw "CONNECTOME_SOURCE no existe: $explicit" }
  $candidate = Get-Item -LiteralPath $explicit
}
if (-not $candidate) {
  $parent = Split-Path -Parent $project
  $roots = @($parent, [Environment]::GetFolderPath("Desktop"), [Environment]::GetFolderPath("MyDocuments"), (Join-Path $env:USERPROFILE "Downloads")) |
    Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -Unique
  foreach ($root in $roots) {
    Write-Host "Buscando en $root ..."
    $candidate = Get-ChildItem -LiteralPath $root -Filter "connectome_783.sqlite" -File -Recurse -ErrorAction SilentlyContinue |
      Where-Object { $_.FullName -ne $target -and $_.Length -gt 100000000 } |
      Sort-Object Length -Descending | Select-Object -First 1
    if ($candidate) { break }
  }
}

if (-not $candidate) {
  Write-Host "No se encontro connectome_783.sqlite en carpetas habituales." -ForegroundColor Yellow
  Write-Host 'Indica la ruta: powershell -ExecutionPolicy Bypass -File .\usar_conectoma_existente.ps1 -Source "C:\ruta\connectome_783.sqlite"'
  exit 1
}

if ($candidate.Length -le 100000000) { throw "La base indicada es demasiado pequena o incompleta." }
$query = Join-Path $project "server\connectome\query_connectome.py"
$validation = & python $query $candidate.FullName status 2>&1
if ($LASTEXITCODE -ne 0) { throw "La base encontrada no supera la validacion: $validation" }

New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
Write-Host "Reutilizando: $($candidate.FullName)"
try {
  New-Item -ItemType HardLink -Path $target -Target $candidate.FullName -ErrorAction Stop | Out-Null
  Write-Host "Conectoma enlazado sin duplicar espacio." -ForegroundColor Green
} catch {
  Write-Host "El enlace no fue posible; copiando la base completa..." -ForegroundColor Yellow
  Copy-Item -LiteralPath $candidate.FullName -Destination $target
  Write-Host "Conectoma copiado correctamente." -ForegroundColor Green
}

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$DataDir = Join-Path $ProjectRoot "server\data"
$Feather = Join-Path $DataDir "proofread_connections_783.feather"
$Database = Join-Path $DataDir "connectome_783.sqlite"
$Url = "https://zenodo.org/records/10676866/files/proofread_connections_783.feather?download=1"
$ExpectedMd5 = "f48f972d262323a102aed49af1396b8a"
New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
Write-Host "Descargando FlyWire v783 oficial (aprox. 852 MB)..."
& curl.exe -L --fail --retry 5 --retry-delay 5 -C - -o $Feather $Url
if ($LASTEXITCODE -ne 0) { throw "La descarga no termino correctamente." }
$ActualMd5 = (Get-FileHash -LiteralPath $Feather -Algorithm MD5).Hash.ToLowerInvariant()
if ($ActualMd5 -ne $ExpectedMd5) { throw "MD5 incorrecto. Archivo incompleto: $ActualMd5" }
Write-Host "Instalando PyArrow..."
& python -m pip install -r (Join-Path $ProjectRoot "requirements-connectome.txt")
if ($LASTEXITCODE -ne 0) { throw "No se pudo instalar PyArrow." }
Write-Host "Construyendo SQLite completo. Puede tardar varios minutos..."
& python (Join-Path $ProjectRoot "tools\build_connectome_index.py") $Feather --output $Database --batch-size 250000
if ($LASTEXITCODE -ne 0) { throw "No se pudo construir SQLite." }
Write-Host "Validando la base..."
& python (Join-Path $ProjectRoot "server\connectome\query_connectome.py") $Database status
if ($LASTEXITCODE -ne 0) { throw "La base se creo pero no supera la validacion." }
Write-Host "CONECTOMA COMPLETO INSTALADO: $Database"

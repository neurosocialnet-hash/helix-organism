$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Config = Join-Path $Root "configuracion-trading212.env"

Write-Host "DNA MARKET HELIX V8.7 - TRADING 212 INVEST" -ForegroundColor Cyan
Write-Host "Empieza en DEMO. La clave necesita lectura y, solo si vas a probar ordenes, permiso de ordenes." -ForegroundColor Yellow
$Environment = Read-Host "Entorno: demo o live (recomendado: demo)"
if ($Environment -ne "live") { $Environment = "demo" }
$ApiKey = Read-Host "API key"
$SecureSecret = Read-Host "API secret" -AsSecureString
$Pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureSecret)
try { $ApiSecret = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($Pointer) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Pointer) }

if ([string]::IsNullOrWhiteSpace($ApiKey) -or [string]::IsNullOrWhiteSpace($ApiSecret)) {
  throw "La API key y el secret son obligatorios."
}
if ($ApiKey.Contains("`n") -or $ApiSecret.Contains("`n")) { throw "Credenciales invalidas." }
$EnableOrders = (Read-Host "Habilitar envio de ordenes en $Environment? Escribe SI para habilitar") -eq "SI"
$LiveConfirm = ""
if ($Environment -eq "live" -and $EnableOrders) {
  Write-Host "ATENCION: esto permite usar dinero real. Primero valida la cuenta DEMO." -ForegroundColor Red
  $LivePhrase = Read-Host "Para confirmar LIVE escribe exactamente: DINERO REAL"
  if ($LivePhrase -ne "DINERO REAL") { $EnableOrders = $false }
  else { $LiveConfirm = "I_UNDERSTAND_REAL_MONEY" }
}
$TradingMode = if ($EnableOrders) { $Environment } else { "disabled" }
$SymbolMap = Read-Host 'Mapa JSON de tickers Trading 212 (ejemplo {"SPY":"SPY_US_EQ"}); Enter deja el ejemplo bloqueado'
if ([string]::IsNullOrWhiteSpace($SymbolMap)) { $SymbolMap = "{}" }
try { $null = $SymbolMap | ConvertFrom-Json -ErrorAction Stop } catch { throw "El mapa de tickers no es JSON valido." }

$Lines = @(
  "T212_ENV=$Environment",
  "T212_API_KEY=$ApiKey",
  "T212_API_SECRET=$ApiSecret",
  "T212_ALLOW_ORDERS=$($EnableOrders.ToString().ToLowerInvariant())",
  "T212_LIVE_CONFIRM=$LiveConfirm",
  "TRADING_MODE=$TradingMode",
  "MAX_ORDER_FRACTION=0.005",
  "MAX_ORDER_VALUE=10",
  "MIN_EXECUTION_CONFIDENCE=0.65",
  "MAX_QUOTE_AGE_MS=900000",
  "T212_SYMBOL_MAP=$SymbolMap",
  "MAX_AUDIT_ENTRIES=2000"
)
[IO.File]::WriteAllLines($Config, $Lines, [Text.UTF8Encoding]::new($false))
$ApiSecret = $null
attrib +h $Config

Write-Host "Configuracion local guardada. Reinicia iniciar.bat." -ForegroundColor Green
Write-Host "Despues abre ADMIN o ejecuta diagnostico.ps1 para comprobar la conexion."
if ($EnableOrders) { Write-Host "Ordenes $Environment habilitadas con limites. Comprueba ADMIN antes de operar." -ForegroundColor Yellow }
else { Write-Host "Las ordenes siguen bloqueadas; la aplicacion funcionara en aprendizaje y simulacion." -ForegroundColor Yellow }

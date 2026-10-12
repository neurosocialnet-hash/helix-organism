$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$file = Join-Path $root 'configuracion-ai.env'
Write-Host 'HELIX / AEROSPACE AI CONFIGURATION' -ForegroundColor Cyan
Write-Host 'The API key is stored only in configuracion-ai.env on this computer.'
$key = Read-Host 'Paste OPENAI_API_KEY'
if ([string]::IsNullOrWhiteSpace($key)) { throw 'OPENAI_API_KEY cannot be empty.' }
$model = Read-Host 'OPENAI_MODEL [gpt-5-mini]'
if ([string]::IsNullOrWhiteSpace($model)) { $model = 'gpt-5-mini' }
$key = $key.Trim().Trim('"').Trim("'")
$model = $model.Trim().Trim('"').Trim("'")
@(
 '# HELIX / AEROSPACE AI - local configuration. Do not share this file.',
 ('OPENAI_API_KEY=' + $key),
 ('OPENAI_MODEL=' + $model)
) | Set-Content -LiteralPath $file -Encoding ASCII
Write-Host ('Saved: ' + $file) -ForegroundColor Green
Write-Host 'Restart HELIX for the backend to reload the AI configuration.' -ForegroundColor Yellow

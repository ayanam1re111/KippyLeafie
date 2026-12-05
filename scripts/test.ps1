$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

$testTemp = Join-Path $projectRoot ".tmp\tests"
New-Item -ItemType Directory -Force -Path $testTemp | Out-Null
$env:TEMP = $testTemp
$env:TMP = $testTemp

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    throw "Python environment is missing. Run scripts/setup.ps1 first."
}

pnpm lint:web
pnpm test:web
pnpm build:web

Push-Location "services\api"
try {
    $ruff = "..\..\.venv\Scripts\ruff.exe"
    if (-not (Test-Path $ruff)) {
        $ruff = "..\..\.venv\Lib\site-packages\bin\ruff.exe"
    }
    & $ruff check app tests migrations
    & "..\..\.venv\Scripts\python.exe" -m pytest
}
finally {
    Pop-Location
}

docker compose config --quiet
Write-Host "All project checks passed."


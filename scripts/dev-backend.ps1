$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $projectRoot ".env"

if (-not (Test-Path $envFile)) {
    throw "Missing .env at $envFile"
}

# Read database settings from .env so the local URL stays in sync with Compose.
$config = @{}
Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
        $config[$matches[1]] = $matches[2]
    }
}

$dbUser = if ($config["POSTGRES_USER"]) { $config["POSTGRES_USER"] } else { "kippy" }
$dbPassword = if ($config["POSTGRES_PASSWORD"]) { $config["POSTGRES_PASSWORD"] } else { "kippy-local-only" }
$dbName = if ($config["POSTGRES_DB"]) { $config["POSTGRES_DB"] } else { "kippyleafie" }
$dbPort = if ($config["POSTGRES_PORT"]) { $config["POSTGRES_PORT"] } else { "5432" }

# Local uvicorn cannot resolve the Compose host "postgres", so use localhost.
$env:KIPPY_DATABASE_URL = "postgresql+psycopg://${dbUser}:${dbPassword}@localhost:${dbPort}/${dbName}"

$container = "kippyleafie-postgres-1"
$running = docker ps --filter "name=^/${container}$" --format "{{.Names}}"
if (-not $running) {
    Write-Host "Starting PostgreSQL ($container)..."
    docker start $container | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Container not found, falling back to docker compose."
        Set-Location $projectRoot
        docker compose up -d postgres
    }
}

Set-Location (Join-Path $projectRoot "services\api")
Write-Host "API at http://localhost:8000 (docs at /docs). Press Ctrl+C to stop."
& ".venv\Scripts\python.exe" -m uvicorn app.main:app --reload

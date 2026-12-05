$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

docker compose config --quiet
Write-Host "Docker Compose configuration is valid."


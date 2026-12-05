$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

docker compose config --quiet
python -m compileall -q services\api\app services\api\migrations services\api\tests

Write-Host "Static M0 checks passed."


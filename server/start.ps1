# Starts the InsightMate backend using the local virtual environment
param(
  [int]$Port = 8000
)

$ErrorActionPreference = 'Stop'

$serverRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $serverRoot

# Activate venv
if (-not (Test-Path ".\.venv\Scripts\Activate.ps1")) {
  Write-Host "Creating virtual environment in .venv..."
  python -m venv .venv
}
. .\.venv\Scripts\Activate.ps1

# Ensure required deps are installed
pip install -r requirements.txt | Out-Null

# Run using a robust entrypoint that fixes PYTHONPATH
python .\run_server.py

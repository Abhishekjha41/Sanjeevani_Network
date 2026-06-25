# Sanjeevani Network — one-command launcher (Windows / PowerShell)
# Starts the AI service, the realtime server and the web client.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

function Find-Exe($names, $extraPaths) {
  foreach ($n in $names) {
    $c = Get-Command $n -ErrorAction SilentlyContinue
    if ($c) { return $c.Source }
  }
  foreach ($p in $extraPaths) { if (Test-Path $p) { return $p } }
  return $null
}

$node = Find-Exe @('node') @("$env:ProgramFiles\nodejs\node.exe", "$env:LOCALAPPDATA\Programs\nodejs\node.exe")
$venvPy = Join-Path $root 'ai\.venv\Scripts\python.exe'
$python = if (Test-Path $venvPy) { $venvPy } else { Find-Exe @('python', 'python3') @("$env:LOCALAPPDATA\Programs\Python\Python312\python.exe") }

if (-not $node)   { throw 'Node.js not found. Install it: winget install OpenJS.NodeJS.LTS' }
if (-not $python) { throw 'Python not found. Install it: winget install Python.Python.3.12' }

Write-Host '🩺 Starting Sanjeevani Network...' -ForegroundColor Green
Write-Host "   node:   $node"
Write-Host "   python: $python"

# 1) AI service (FastAPI / uvicorn) on :5001
Start-Process -FilePath $python -ArgumentList '-m','uvicorn','main:app','--host','127.0.0.1','--port','5001' `
  -WorkingDirectory (Join-Path $root 'ai') -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $root 'ai\ai.out.log') -RedirectStandardError (Join-Path $root 'ai\ai.err.log')

# 2) Realtime server (Express + Socket.IO) on :4000
Start-Process -FilePath $node -ArgumentList 'src\index.js' `
  -WorkingDirectory (Join-Path $root 'server') -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $root 'server\server.out.log') -RedirectStandardError (Join-Path $root 'server\server.err.log')

# 3) Web client (Vite) on :5173
$vite = Join-Path $root 'client\node_modules\vite\bin\vite.js'
Start-Process -FilePath $node -ArgumentList $vite `
  -WorkingDirectory (Join-Path $root 'client') -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $root 'client\dev.out.log') -RedirectStandardError (Join-Path $root 'client\dev.err.log')

Start-Sleep 8
Write-Host ''
Write-Host '✅ Sanjeevani Network is live:' -ForegroundColor Green
Write-Host '   Web app : http://localhost:5173'
Write-Host '   API     : http://localhost:4000'
Write-Host '   AI      : http://127.0.0.1:5001/docs'
Write-Host ''
Write-Host 'Open http://localhost:5173 in your browser. Logs are written next to each service.'

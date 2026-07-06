# ═══════════════════════════════════════════════════════════
# LANZADOR DE UMBRAL — Isekai Fantasy
# Inicia Ollama, el servidor web local y abre el navegador.
# ═══════════════════════════════════════════════════════════
param(
  [int]$Port = 8000,
  [string]$Model = 'qwen2.5:7b'
)

$ErrorActionPreference = 'Stop'
$host.ui.RawUI.WindowTitle = 'UMBRAL — Launcher'

function Test-OllamaRunning {
  try {
    $r = Invoke-WebRequest -Uri 'http://localhost:11434/api/tags' -Method GET -UseBasicParsing -TimeoutSec 3
    return $r.StatusCode -eq 200
  } catch {
    return $false
  }
}

function Test-ModelAvailable($modelName) {
  try {
    $r = Invoke-WebRequest -Uri 'http://localhost:11434/api/tags' -Method GET -UseBasicParsing -TimeoutSec 5
    $data = $r.Content | ConvertFrom-Json
    $models = $data.models | ForEach-Object { $_.name }
    return $models -contains $modelName
  } catch {
    return $false
  }
}

Clear-Host
Write-Host @"
  _   _ __  __ ____  ____   _      _
 | | | |  \/  | __ )|  _ \ / \    | |
 | | | | |\/| |  _ \| |_) / _ \   | |
 | |_| | |  | | |_) |  __/ ___ \  | |___
  \___/|_|  |_|____/|_| /_/   \_\ |_____|

  Novela Isekai Interactiva con IA local
"@ -ForegroundColor Yellow

# ── 1. OLLAMA ─────────────────────────────────────────────
$ollamaStartedByUs = $false
$ollamaProcess = $null

if (Test-OllamaRunning) {
  Write-Host "[OK] Ollama ya está corriendo." -ForegroundColor Green
} else {
  Write-Host "[INFO] Iniciando Ollama..." -ForegroundColor Cyan
  $ollamaPath = Get-Command ollama -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue
  if (-not $ollamaPath) {
    $ollamaPath = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"
  }
  if (-not (Test-Path $ollamaPath)) {
    Write-Host "[ERROR] No se encontró ollama.exe. ¿Está Ollama instalado?" -ForegroundColor Red
    Read-Host "Pulsa Enter para salir"
    exit 1
  }

  $ollamaProcess = Start-Process -FilePath $ollamaPath -ArgumentList 'serve' -PassThru -WindowStyle Hidden
  $ollamaStartedByUs = $true

  # Esperar a que Ollama responda (máx 30s)
  $ready = $false
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    if (Test-OllamaRunning) { $ready = $true; break }
    Write-Host "." -NoNewline -ForegroundColor Cyan
  }
  Write-Host ''

  if (-not $ready) {
    Write-Host "[ERROR] Ollama no respondió a tiempo." -ForegroundColor Red
    if ($ollamaProcess) { Stop-Process -Id $ollamaProcess.Id -Force -ErrorAction SilentlyContinue }
    Read-Host "Pulsa Enter para salir"
    exit 1
  }
  Write-Host "[OK] Ollama iniciado." -ForegroundColor Green
}

# ── 2. MODELO ─────────────────────────────────────────────
Write-Host "[INFO] Verificando modelo $Model..." -ForegroundColor Cyan
if (-not (Test-ModelAvailable $Model)) {
  Write-Host "[AVISO] El modelo $Model no está descargado." -ForegroundColor Yellow
  $resp = Read-Host "¿Descargarlo ahora? (s/n)"
  if ($resp -match '^[sS]') {
    ollama pull $Model
  } else {
    Write-Host "[ERROR] No se puede continuar sin el modelo. Cambia el modelo en src/config/llm.js" -ForegroundColor Red
    if ($ollamaStartedByUs -and $ollamaProcess) { Stop-Process -Id $ollamaProcess.Id -Force -ErrorAction SilentlyContinue }
    Read-Host "Pulsa Enter para salir"
    exit 1
  }
} else {
  Write-Host "[OK] Modelo $Model disponible." -ForegroundColor Green
}

# ── 3. SERVIDOR WEB ───────────────────────────────────────
Write-Host "[INFO] Iniciando servidor web en http://localhost:$Port ..." -ForegroundColor Cyan
$gameDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$pythonCmd = Get-Command python -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue
if (-not $pythonCmd) { $pythonCmd = Get-Command python3 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue }
if (-not $pythonCmd) {
  Write-Host "[ERROR] No se encontró Python. Necesitas Python instalado." -ForegroundColor Red
  if ($ollamaStartedByUs -and $ollamaProcess) { Stop-Process -Id $ollamaProcess.Id -Force -ErrorAction SilentlyContinue }
  Read-Host "Pulsa Enter para salir"
  exit 1
}

$serverProcess = Start-Process -FilePath $pythonCmd -ArgumentList '-m','http.server',$Port -WorkingDirectory $gameDir -PassThru -WindowStyle Hidden

# Esperar a que el servidor responda
$ready = $false
for ($i = 0; $i -lt 10; $i++) {
  Start-Sleep -Seconds 1
  try {
    $r = Invoke-WebRequest -Uri "http://localhost:$Port/index.html" -Method GET -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -eq 200) { $ready = $true; break }
  } catch {}
}

if (-not $ready) {
  Write-Host "[ERROR] El servidor web no respondió a tiempo." -ForegroundColor Red
  Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue
  if ($ollamaStartedByUs -and $ollamaProcess) { Stop-Process -Id $ollamaProcess.Id -Force -ErrorAction SilentlyContinue }
  Read-Host "Pulsa Enter para salir"
  exit 1
}
Write-Host "[OK] Servidor web listo." -ForegroundColor Green

# ── 4. ABRIR NAVEGADOR ────────────────────────────────────
Write-Host "[INFO] Abriendo el juego en el navegador..." -ForegroundColor Cyan
Start-Process "http://localhost:$Port"

Write-Host ''
Write-Host "-----------------------------------------------------------" -ForegroundColor DarkGray
Write-Host "  UMBRAL esta corriendo en: http://localhost:$Port" -ForegroundColor Green
Write-Host "  Modelo de IA: $Model" -ForegroundColor Green
Write-Host "-----------------------------------------------------------" -ForegroundColor DarkGray
Write-Host ''
Write-Host "Cierra esta ventana o pulsa Enter para detener todo." -ForegroundColor Yellow
Read-Host | Out-Null

# ── 5. LIMPIEZA ───────────────────────────────────────────
Write-Host "[INFO] Deteniendo servicios..." -ForegroundColor Cyan
Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue
if ($ollamaStartedByUs -and $ollamaProcess) {
  Stop-Process -Id $ollamaProcess.Id -Force -ErrorAction SilentlyContinue
}
Write-Host "[OK] Servicios detenidos. Hasta pronto, héroe." -ForegroundColor Green
Start-Sleep -Seconds 1

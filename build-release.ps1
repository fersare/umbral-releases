# ═══════════════════════════════════════════════════════════
# BUILD RELEASE — UMBRAL (Tauri)
# Actualiza la versión, compila la app y genera el instalador MSI.
# ═══════════════════════════════════════════════════════════
param(
  [string]$Version = ""
)

$ErrorActionPreference = 'Stop'
$host.ui.RawUI.WindowTitle = 'UMBRAL — Build Release'

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
$tauriConfPath = Join-Path (Join-Path $root 'src-tauri') 'tauri.conf.json'
$cargoPath     = Join-Path (Join-Path $root 'src-tauri') 'Cargo.toml'

function Read-CurrentVersion {
  param([string]$Path)
  $content = Get-Content -LiteralPath $Path -Raw
  if ($Path -match 'tauri\.conf\.json$') {
    $json = $content | ConvertFrom-Json
    return $json.version
  } else {
    # Cargo.toml: version = "x.y.z"
    $m = [regex]::Match($content, '^version\s*=\s*"([^"]+)"', [System.Text.RegularExpressions.RegexOptions]::Multiline)
    if ($m.Success) { return $m.Groups[1].Value }
  }
  return $null
}

function Write-Version {
  param([string]$Path, [string]$NewVersion)
  $content = Get-Content -LiteralPath $Path -Raw -Encoding UTF8
  if ($Path -match 'tauri\.conf\.json$') {
    $content = [regex]::Replace($content, '"version"\s*:\s*"[^"]+"', ('"version": "' + $NewVersion + '"'))
  } else {
    $content = [regex]::Replace($content, '^(version\s*=\s*")([^"]+)(")', "`${1}$NewVersion`${3}", [System.Text.RegularExpressions.RegexOptions]::Multiline)
  }
  # Guardar sin BOM
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $content, $utf8)
}

function Bump-Version {
  param([string]$Current)
  $parts = $Current -split '\.'
  if ($parts.Length -lt 3) { $parts += @('0','0','0') }
  [int]$major = $parts[0]
  [int]$minor = $parts[1]
  [int]$patch = $parts[2]
  $patch++
  return "$major.$minor.$patch"
}

# ── 1. OBTENER VERSIÓN ─────────────────────────────────────
$currentVersion = Read-CurrentVersion -Path $tauriConfPath
if (-not $currentVersion) {
  Write-Host "[ERROR] No se pudo leer la versión actual." -ForegroundColor Red
  exit 1
}

if (-not $Version) {
  $suggested = Bump-Version -Current $currentVersion
  $Version = Read-Host "Versión actual: $currentVersion. Nueva versión [sugerida: $suggested]"
  if (-not $Version) { $Version = $suggested }
}

if (-not ($Version -match '^\d+\.\d+\.\d+$')) {
  Write-Host "[ERROR] Versión inválida. Usa el formato x.y.z (ej: 1.0.1)." -ForegroundColor Red
  exit 1
}

Write-Host "`n[INFO] Actualizando versión: $currentVersion -> $Version" -ForegroundColor Cyan

# ── 2. ACTUALIZAR ARCHIVOS ─────────────────────────────────
Write-Version -Path $tauriConfPath -NewVersion $Version
Write-Version -Path $cargoPath -NewVersion $Version
Write-Host "[OK] src-tauri/tauri.conf.json y src-tauri/Cargo.toml actualizados." -ForegroundColor Green

# ── 3. COMPILAR ────────────────────────────────────────────
Write-Host "`n[INFO] Compilando UMBRAL v$Version..." -ForegroundColor Cyan
Set-Location -LiteralPath $root

# Asegurar que Rust está en PATH
$rustPath = [System.Environment]::GetEnvironmentVariable('PATH', 'User')
if ($rustPath) { $env:PATH = "$rustPath;$env:PATH" }

cmd /c "npx tauri build"
if ($LASTEXITCODE -ne 0) {
  Write-Host "`n[ERROR] La compilación falló." -ForegroundColor Red
  exit 1
}

# ── 4. MOSTRAR RESULTADO ───────────────────────────────────
$msiPath = Join-Path (Join-Path (Join-Path (Join-Path (Join-Path (Join-Path $root 'src-tauri') 'target') 'release') 'bundle') 'msi') "UMBRAL_${Version}_x64_en-US.msi"
if (Test-Path $msiPath) {
  $sizeMB = [math]::Round((Get-Item -LiteralPath $msiPath).Length / 1MB, 2)
  Write-Host "`n[OK] Instalador generado correctamente." -ForegroundColor Green
  Write-Host "     $msiPath" -ForegroundColor Green
  Write-Host "     Tamaño: $sizeMB MB" -ForegroundColor Green
} else {
  Write-Host "`n[AVISO] No se encontró el MSI en la ruta esperada." -ForegroundColor Yellow
}

Write-Host "`nPresiona Enter para salir." -ForegroundColor DarkGray
Read-Host | Out-Null

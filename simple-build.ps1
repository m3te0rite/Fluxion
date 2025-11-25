# Fluxion IDE - Simple Builder
# A simplified build script that works reliably

param(
    [string]$Version = "1.0.0"
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FLUXION IDE - Simple Builder" -ForegroundColor Cyan
Write-Host "  Version: $Version" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Install dependencies
Write-Host "[1/4] Installing dependencies..." -ForegroundColor Yellow
npm install --ignore-scripts
Write-Host "  Done" -ForegroundColor Green
Write-Host ""

# Step 2: Compile
Write-Host "[2/4] Compiling TypeScript..." -ForegroundColor Yellow
Write-Host "  This may take 5-10 minutes..." -ForegroundColor Gray
npm run compile
Write-Host "  Done" -ForegroundColor Green
Write-Host ""

# Step 3: Create distribution folder
Write-Host "[3/4] Creating distribution..." -ForegroundColor Yellow

$distDir = "dist\fluxion-$Version"
if (Test-Path $distDir) {
    Remove-Item $distDir -Recurse -Force
}
New-Item -ItemType Directory -Path $distDir -Force | Out-Null

# Copy essential files
Write-Host "  Copying files..." -ForegroundColor Gray
Copy-Item "out" -Destination $distDir -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item "extensions" -Destination $distDir -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item "resources" -Destination $distDir -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item "node_modules" -Destination $distDir -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item "product.json" -Destination $distDir -Force -ErrorAction SilentlyContinue
Copy-Item "package.json" -Destination $distDir -Force -ErrorAction SilentlyContinue

# Copy documentation
Copy-Item "FLUXION_README.md" -Destination "$distDir\README.md" -Force -ErrorAction SilentlyContinue
Copy-Item "QUICK_START.md" -Destination $distDir -Force -ErrorAction SilentlyContinue

Write-Host "  Done" -ForegroundColor Green
Write-Host ""

# Step 4: Create package
Write-Host "[4/4] Creating ZIP package..." -ForegroundColor Yellow

$zipFile = "fluxion-$Version.zip"
if (Test-Path $zipFile) {
    Remove-Item $zipFile -Force
}

Compress-Archive -Path $distDir -DestinationPath $zipFile -CompressionLevel Optimal

$zipSize = (Get-Item $zipFile).Length / 1MB
Write-Host "  Package created: $zipFile" -ForegroundColor Green
Write-Host "  Size: $([math]::Round($zipSize, 2)) MB" -ForegroundColor Gray

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  BUILD COMPLETE!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Download Electron from:" -ForegroundColor White
Write-Host "     https://github.com/electron/electron/releases" -ForegroundColor Gray
Write-Host "  2. Extract Electron to: $distDir" -ForegroundColor White
Write-Host "  3. Rename electron.exe to Fluxion.exe" -ForegroundColor White
Write-Host "  4. Move app files to resources\app\" -ForegroundColor White
Write-Host ""
Write-Host "Or use the full packager once it's fixed:" -ForegroundColor Yellow
Write-Host "  .\package-fluxion.ps1" -ForegroundColor White
Write-Host ""

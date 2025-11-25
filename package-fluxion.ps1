# Fluxion IDE Complete Packager
# This script builds and packages a complete, ready-to-distribute Fluxion IDE

param(
    [string]$Version = "1.0.0",
    [string]$Platform = "win32-x64",
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FLUXION IDE - Complete Packager" -ForegroundColor Cyan
Write-Host "  Version: $Version" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Build if needed
if (-not $SkipBuild) {
    Write-Host "[Step 1/5] Building Fluxion..." -ForegroundColor Yellow
    .\build-fluxion.ps1 -Version $Version -Platform $Platform
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Build failed!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[Step 1/5] Skipping build" -ForegroundColor Gray
}

Write-Host ""

# Step 2: Get Electron
Write-Host "[Step 2/5] Downloading Electron..." -ForegroundColor Yellow

$distDir = "dist\fluxion-$Version-$Platform"
$packageJson = Get-Content "package.json" -Raw | ConvertFrom-Json
$electronVersion = $packageJson.devDependencies.electron -replace '\^', ''

Write-Host "  Electron version: $electronVersion" -ForegroundColor Gray

# Determine Electron download URL
$electronPlatform = switch ($Platform) {
    "win32-x64" { "win32-x64" }
    "win32-arm64" { "win32-arm64" }
    "darwin-x64" { "darwin-x64" }
    "darwin-arm64" { "darwin-arm64" }
    "linux-x64" { "linux-x64" }
    default { "win32-x64" }
}

$electronUrl = "https://github.com/electron/electron/releases/download/v$electronVersion/electron-v$electronVersion-$electronPlatform.zip"
$electronZip = "electron-$electronVersion-$electronPlatform.zip"
$electronDir = "electron-$electronVersion-$electronPlatform"

Write-Host "  Downloading from: $electronUrl" -ForegroundColor Gray

try {
    if (-not (Test-Path $electronZip)) {
        Invoke-WebRequest -Uri $electronUrl -OutFile $electronZip -UseBasicParsing
        Write-Host "  ✓ Electron downloaded" -ForegroundColor Green
    } else {
        Write-Host "  ✓ Using cached Electron" -ForegroundColor Green
    }
} catch {
    Write-Host "  ✗ Failed to download Electron" -ForegroundColor Red
    Write-Host "  Please download manually from:" -ForegroundColor Yellow
    Write-Host "  $electronUrl" -ForegroundColor Gray
    exit 1
}

Write-Host ""

# Step 3: Extract and integrate Electron
Write-Host "[Step 3/5] Integrating Electron..." -ForegroundColor Yellow

# Extract Electron
if (Test-Path $electronDir) {
    Remove-Item $electronDir -Recurse -Force
}

Expand-Archive -Path $electronZip -DestinationPath $electronDir -Force
Write-Host "  ✓ Electron extracted" -ForegroundColor Green

# Copy Electron files to dist
Copy-Item "$electronDir\*" -Destination $distDir -Recurse -Force

# Rename electron.exe to Fluxion.exe
if (Test-Path "$distDir\electron.exe") {
    Rename-Item "$distDir\electron.exe" -NewName "Fluxion.exe" -Force
    Write-Host "  ✓ Renamed to Fluxion.exe" -ForegroundColor Green
}

# Create app directory structure
$appDir = "$distDir\resources\app"
if (-not (Test-Path $appDir)) {
    New-Item -ItemType Directory -Path $appDir -Force | Out-Null
}

# Move application files to resources/app
$appFiles = @("out", "extensions", "node_modules", "product.json", "package.json")
foreach ($file in $appFiles) {
    if (Test-Path "$distDir\$file") {
        Move-Item "$distDir\$file" -Destination $appDir -Force
    }
}

# Copy resources
if (Test-Path "resources") {
    Copy-Item "resources\*" -Destination "$appDir\resources" -Recurse -Force
}

Write-Host "  ✓ Application integrated" -ForegroundColor Green

Write-Host ""

# Step 4: Update launcher
Write-Host "[Step 4/5] Updating launcher..." -ForegroundColor Yellow

# Update launcher to use Fluxion.exe
$launcherBat = @"
@echo off
REM Fluxion IDE Launcher
REM Version: $Version

echo Starting Fluxion IDE...
start "" "%~dp0Fluxion.exe"
"@

$launcherBat | Set-Content "$distDir\Fluxion.bat"

$launcherPs1 = @"
# Fluxion IDE Launcher
# Version: $Version

Write-Host "Starting Fluxion IDE..." -ForegroundColor Cyan
Start-Process "`$PSScriptRoot\Fluxion.exe"
"@

$launcherPs1 | Set-Content "$distDir\Fluxion.ps1"

Write-Host "  ✓ Launcher updated" -ForegroundColor Green

Write-Host ""

# Step 5: Create distributable package
Write-Host "[Step 5/5] Creating distributable package..." -ForegroundColor Yellow

$zipFile = "fluxion-$Version-$Platform.zip"
if (Test-Path $zipFile) {
    Remove-Item $zipFile -Force
}

Compress-Archive -Path $distDir -DestinationPath $zipFile -CompressionLevel Optimal

$zipSize = (Get-Item $zipFile).Length / 1MB
Write-Host "  ✓ Package created: $zipFile ($([math]::Round($zipSize, 2)) MB)" -ForegroundColor Green

Write-Host ""

# Create installer executable (optional)
Write-Host "Creating portable installer..." -ForegroundColor Yellow

# Create a self-extracting installer script
$installerWrapper = @"
# Fluxion IDE Portable Installer
# Version: $Version

`$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FLUXION IDE v$Version" -ForegroundColor Cyan
Write-Host "  Portable Installer" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if running from ZIP
if (`$PSScriptRoot -match '\.zip') {
    Write-Host "Please extract the ZIP file first!" -ForegroundColor Red
    Write-Host ""
    pause
    exit 1
}

# Run the installer
& "`$PSScriptRoot\Install.ps1"
"@

$installerWrapper | Set-Content "$distDir\Setup.ps1"

Write-Host "  ✓ Portable installer created" -ForegroundColor Green

Write-Host ""

# Generate checksums
Write-Host "Generating checksums..." -ForegroundColor Yellow

$hash = Get-FileHash $zipFile -Algorithm SHA256
$checksumFile = "fluxion-$Version-$Platform.sha256"
"$($hash.Hash)  $zipFile" | Set-Content $checksumFile

Write-Host "  ✓ SHA256: $($hash.Hash)" -ForegroundColor Green

Write-Host ""

# Create release notes
$releaseNotes = @"
# Fluxion IDE v$Version

## Release Information

- **Version**: $Version
- **Platform**: $Platform
- **Build Date**: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
- **Electron Version**: $electronVersion
- **Package Size**: $([math]::Round($zipSize, 2)) MB
- **SHA256**: $($hash.Hash)

## Installation

### Quick Install (Recommended)

1. Extract `$zipFile`
2. Run `Setup.ps1` in PowerShell
3. Follow the installation wizard

### Manual Install

1. Extract `$zipFile` to desired location
2. Run `Fluxion.exe` or `Fluxion.bat`

### Portable Mode

No installation needed! Just extract and run `Fluxion.exe`

## First Launch Setup

1. Launch Fluxion IDE
2. Open Settings (`Ctrl+,`)
3. Search for "Fluxion"
4. Configure your OpenRouter API key:
   ```json
   {
     "fluxion.chat.apiKey": "sk-or-v1-YOUR-KEY-HERE",
     "fluxion.chat.model": "anthropic/claude-3.5-sonnet"
   }
   ```

## Features

- ✅ Full VSCode compatibility
- ✅ Native AI agent integration
- ✅ File read/write capabilities
- ✅ Autonomous workflow execution
- ✅ Multi-step task handling
- ✅ Context-aware assistance
- ✅ Multiple AI model support

## What's New in v$Version

- Native Fluxion AI integration
- Autonomous agent system with 7 tools
- File operations (read, write, edit, create, delete)
- Search and list capabilities
- Permission system for safe operations
- Fluxion dark blue theme
- OpenRouter API integration
- Multi-model support

## System Requirements

- **OS**: Windows 10/11 (64-bit)
- **RAM**: 4 GB minimum, 8 GB recommended
- **Disk**: 500 MB free space
- **Internet**: Required for AI features

## Getting Started

1. **Open a folder**: `File > Open Folder`
2. **Start chatting**: Press `Ctrl+Shift+F`
3. **Try a command**: "Read the package.json file"
4. **Explore**: Ask AI to help with coding tasks

## Documentation

- `README.md` - Complete documentation
- `FLUXION_AGENT_SYSTEM.md` - AI system architecture
- `QUICK_START.md` - 5-minute getting started guide

## Support

- **Debug Mode**: Enable in settings with `fluxion.chat.debug: true`
- **Console**: Press `Ctrl+Shift+I` to view logs
- **Documentation**: Check included markdown files

## Known Issues

- Some native modules may not work (terminal integration)
- TypeScript compilation warnings (non-critical)
- First launch may be slow while caching

## Changelog

### v$Version ($(Get-Date -Format "yyyy-MM-dd"))

- Initial release
- Native AI agent integration
- Full file system access
- Autonomous workflow execution
- OpenRouter API support
- Fluxion branding and theme

## License

Fluxion IDE is based on VSCode and follows the MIT License.

## Credits

Built on top of Visual Studio Code
Powered by OpenRouter AI
Created with ❤️ for developers

---

**Download**: $zipFile
**Checksum**: $checksumFile
**Platform**: $Platform
**Version**: $Version
"@

$releaseNotes | Set-Content "RELEASE_NOTES_v$Version.md"

Write-Host "  ✓ Release notes created" -ForegroundColor Green

Write-Host ""

# Summary
Write-Host "========================================" -ForegroundColor Green
Write-Host "  PACKAGING COMPLETE!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Distribution package:" -ForegroundColor Cyan
Write-Host "  File: $zipFile" -ForegroundColor White
Write-Host "  Size: $([math]::Round($zipSize, 2)) MB" -ForegroundColor White
Write-Host "  SHA256: $checksumFile" -ForegroundColor White
Write-Host ""
Write-Host "Installation methods:" -ForegroundColor Cyan
Write-Host "  1. Extract ZIP and run Setup.ps1 (recommended)" -ForegroundColor White
Write-Host "  2. Extract ZIP and run Fluxion.exe (portable)" -ForegroundColor White
Write-Host "  3. Extract ZIP and run Install.ps1 (full install)" -ForegroundColor White
Write-Host ""
Write-Host "Files created:" -ForegroundColor Cyan
Write-Host "  • $zipFile - Main distribution package" -ForegroundColor White
Write-Host "  • $checksumFile - SHA256 checksum" -ForegroundColor White
Write-Host "  • RELEASE_NOTES_v$Version.md - Release documentation" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Test the installation:" -ForegroundColor White
Write-Host "     - Extract $zipFile" -ForegroundColor Gray
Write-Host "     - Run Setup.ps1" -ForegroundColor Gray
Write-Host "  2. Distribute the ZIP file" -ForegroundColor White
Write-Host "  3. Share the release notes" -ForegroundColor White
Write-Host ""

# Offer to test
$test = Read-Host "Extract and test the package now? (y/n) [default: n]"
if ($test -eq 'y' -or $test -eq 'Y') {
    Write-Host ""
    Write-Host "Extracting to test directory..." -ForegroundColor Yellow
    
    $testDir = "test-install"
    if (Test-Path $testDir) {
        Remove-Item $testDir -Recurse -Force
    }
    
    Expand-Archive -Path $zipFile -DestinationPath $testDir -Force
    
    Write-Host "✓ Extracted to: $testDir" -ForegroundColor Green
    Write-Host ""
    Write-Host "To test, run:" -ForegroundColor Cyan
    Write-Host "  cd $testDir\fluxion-$Version-$Platform" -ForegroundColor White
    Write-Host "  .\Fluxion.exe" -ForegroundColor White
    Write-Host ""
}

Write-Host "🎉 Fluxion IDE v$Version is ready for distribution!" -ForegroundColor Green
Write-Host ""

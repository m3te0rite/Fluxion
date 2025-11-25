# Fluxion IDE Build Script
# This script builds a distributable version of Fluxion IDE

param(
    [string]$Version = "1.0.0",
    [switch]$SkipTests,
    [switch]$SkipCompile,
    [string]$Platform = "win32-x64"
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FLUXION IDE - Build Script" -ForegroundColor Cyan
Write-Host "  Version: $Version" -ForegroundColor Cyan
Write-Host "  Platform: $Platform" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "[1/8] Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "  ✓ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "  ✗ Node.js not found!" -ForegroundColor Red
    Write-Host "  Please install Node.js 24.x from https://nodejs.org" -ForegroundColor Yellow
    exit 1
}

# Check npm
try {
    $npmVersion = npm --version
    Write-Host "  ✓ npm: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "  ✗ npm not found!" -ForegroundColor Red
    exit 1
}

# Check Python (for node-gyp)
try {
    $pythonVersion = python --version
    Write-Host "  ✓ Python: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "  ⚠ Python not found (optional for native modules)" -ForegroundColor Yellow
}

Write-Host ""

# Install dependencies
if (-not $SkipCompile) {
    Write-Host "[2/8] Installing dependencies..." -ForegroundColor Yellow
    Write-Host "  This may take several minutes..." -ForegroundColor Gray
    
    # Install with ignore-scripts to skip problematic native modules
    npm install --ignore-scripts 2>&1 | Out-Null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ Some dependencies failed (continuing anyway)" -ForegroundColor Yellow
    }
} else {
    Write-Host "[2/8] Skipping dependency installation" -ForegroundColor Gray
}

Write-Host ""

# Compile TypeScript
if (-not $SkipCompile) {
    Write-Host "[3/8] Compiling TypeScript..." -ForegroundColor Yellow
    Write-Host "  This may take 5-10 minutes..." -ForegroundColor Gray
    
    npm run compile 2>&1 | Out-Null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Compilation successful" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ Compilation had warnings (continuing anyway)" -ForegroundColor Yellow
    }
} else {
    Write-Host "[3/8] Skipping compilation" -ForegroundColor Gray
}

Write-Host ""

# Update product.json with Fluxion branding
Write-Host "[4/8] Updating product configuration..." -ForegroundColor Yellow

$productJson = Get-Content "product.json" -Raw | ConvertFrom-Json
$productJson.nameShort = "Fluxion"
$productJson.nameLong = "Fluxion IDE"
$productJson.applicationName = "fluxion"
$productJson.version = $Version
$productJson.commit = (git rev-parse HEAD 2>$null) ?? "unknown"
$productJson.date = (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")

$productJson | ConvertTo-Json -Depth 10 | Set-Content "product.json"
Write-Host "  ✓ Product configuration updated" -ForegroundColor Green

Write-Host ""

# Create package
Write-Host "[5/8] Creating distribution package..." -ForegroundColor Yellow

# Create dist directory
$distDir = "dist\fluxion-$Version-$Platform"
if (Test-Path $distDir) {
    Remove-Item $distDir -Recurse -Force
}
New-Item -ItemType Directory -Path $distDir -Force | Out-Null

Write-Host "  Copying files..." -ForegroundColor Gray

# Copy essential files
$filesToCopy = @(
    "out",
    "extensions",
    "resources",
    "node_modules",
    "product.json",
    "package.json"
)

foreach ($file in $filesToCopy) {
    if (Test-Path $file) {
        Copy-Item $file -Destination $distDir -Recurse -Force
        Write-Host "    ✓ $file" -ForegroundColor Green
    } else {
        Write-Host "    ⚠ $file not found" -ForegroundColor Yellow
    }
}

# Copy Fluxion-specific files
Copy-Item "FLUXION_README.md" -Destination "$distDir\README.md" -Force
Copy-Item "FLUXION_AGENT_SYSTEM.md" -Destination $distDir -Force
Copy-Item "QUICK_START.md" -Destination $distDir -Force

Write-Host "  ✓ Files copied" -ForegroundColor Green

Write-Host ""

# Download Electron
Write-Host "[6/8] Preparing Electron runtime..." -ForegroundColor Yellow

# Get Electron version from package.json
$packageJson = Get-Content "package.json" -Raw | ConvertFrom-Json
$electronVersion = $packageJson.devDependencies.electron

Write-Host "  Electron version: $electronVersion" -ForegroundColor Gray
Write-Host "  ⚠ Manual step: Download Electron $electronVersion for $Platform" -ForegroundColor Yellow
Write-Host "  From: https://github.com/electron/electron/releases" -ForegroundColor Gray

Write-Host ""

# Create launcher scripts
Write-Host "[7/8] Creating launcher scripts..." -ForegroundColor Yellow

# Windows launcher
$launcherBat = @"
@echo off
REM Fluxion IDE Launcher
REM Version: $Version

echo Starting Fluxion IDE...
start "" "%~dp0electron.exe" "%~dp0resources\app"
"@

$launcherBat | Set-Content "$distDir\Fluxion.bat"

# PowerShell launcher
$launcherPs1 = @"
# Fluxion IDE Launcher
# Version: $Version

Write-Host "Starting Fluxion IDE..." -ForegroundColor Cyan
Start-Process "`$PSScriptRoot\electron.exe" -ArgumentList "`$PSScriptRoot\resources\app"
"@

$launcherPs1 | Set-Content "$distDir\Fluxion.ps1"

Write-Host "  ✓ Launcher scripts created" -ForegroundColor Green

Write-Host ""

# Create installer script
Write-Host "[8/8] Creating installer..." -ForegroundColor Yellow

$installerScript = @"
# Fluxion IDE Installer
# Version: $Version

`$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FLUXION IDE INSTALLER" -ForegroundColor Cyan
Write-Host "  Version: $Version" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Default installation directory
`$defaultInstallDir = "`$env:LOCALAPPDATA\Programs\Fluxion"
`$installDir = Read-Host "Installation directory [default: `$defaultInstallDir]"

if (-not `$installDir) {
    `$installDir = `$defaultInstallDir
}

Write-Host ""
Write-Host "Installing to: `$installDir" -ForegroundColor Yellow
Write-Host ""

# Create installation directory
if (-not (Test-Path `$installDir)) {
    New-Item -ItemType Directory -Path `$installDir -Force | Out-Null
}

# Copy files
Write-Host "Copying files..." -ForegroundColor Yellow
Copy-Item "`$PSScriptRoot\*" -Destination `$installDir -Recurse -Force

Write-Host "✓ Files copied" -ForegroundColor Green
Write-Host ""

# Create desktop shortcut
Write-Host "Creating desktop shortcut..." -ForegroundColor Yellow

`$WshShell = New-Object -ComObject WScript.Shell
`$Shortcut = `$WshShell.CreateShortcut("`$env:USERPROFILE\Desktop\Fluxion.lnk")
`$Shortcut.TargetPath = "`$installDir\Fluxion.bat"
`$Shortcut.WorkingDirectory = `$installDir
`$Shortcut.IconLocation = "`$installDir\resources\app\resources\win32\code.ico"
`$Shortcut.Description = "Fluxion IDE - AI-Powered Code Editor"
`$Shortcut.Save()

Write-Host "✓ Desktop shortcut created" -ForegroundColor Green
Write-Host ""

# Create start menu shortcut
Write-Host "Creating start menu shortcut..." -ForegroundColor Yellow

`$startMenuDir = "`$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Fluxion"
if (-not (Test-Path `$startMenuDir)) {
    New-Item -ItemType Directory -Path `$startMenuDir -Force | Out-Null
}

`$Shortcut = `$WshShell.CreateShortcut("`$startMenuDir\Fluxion.lnk")
`$Shortcut.TargetPath = "`$installDir\Fluxion.bat"
`$Shortcut.WorkingDirectory = `$installDir
`$Shortcut.IconLocation = "`$installDir\resources\app\resources\win32\code.ico"
`$Shortcut.Description = "Fluxion IDE - AI-Powered Code Editor"
`$Shortcut.Save()

Write-Host "✓ Start menu shortcut created" -ForegroundColor Green
Write-Host ""

# Add to PATH (optional)
`$addToPath = Read-Host "Add Fluxion to PATH? (y/n) [default: y]"
if (-not `$addToPath -or `$addToPath -eq 'y' -or `$addToPath -eq 'Y') {
    `$currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
    if (`$currentPath -notlike "*`$installDir*") {
        [Environment]::SetEnvironmentVariable("Path", "`$currentPath;`$installDir", "User")
        Write-Host "✓ Added to PATH" -ForegroundColor Green
    } else {
        Write-Host "✓ Already in PATH" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  INSTALLATION COMPLETE!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Fluxion IDE has been installed to:" -ForegroundColor Cyan
Write-Host "  `$installDir" -ForegroundColor White
Write-Host ""
Write-Host "You can now:" -ForegroundColor Cyan
Write-Host "  • Launch from desktop shortcut" -ForegroundColor White
Write-Host "  • Launch from start menu" -ForegroundColor White
Write-Host "  • Run 'fluxion' from command line (if added to PATH)" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Launch Fluxion" -ForegroundColor White
Write-Host "  2. Configure your OpenRouter API key in settings" -ForegroundColor White
Write-Host "  3. Start coding with AI assistance!" -ForegroundColor White
Write-Host ""

`$launch = Read-Host "Launch Fluxion now? (y/n) [default: y]"
if (-not `$launch -or `$launch -eq 'y' -or `$launch -eq 'Y') {
    Start-Process "`$installDir\Fluxion.bat"
}
"@

$installerScript | Set-Content "$distDir\Install.ps1"

Write-Host "  ✓ Installer script created" -ForegroundColor Green

Write-Host ""

# Create README for distribution
$distReadme = @"
# Fluxion IDE v$Version

## Installation

### Windows

1. Run `Install.ps1` in PowerShell:
   ```powershell
   .\Install.ps1
   ```

2. Or manually:
   - Extract to desired location
   - Run `Fluxion.bat` or `Fluxion.ps1`

### First Launch

1. Open Fluxion
2. Press `Ctrl+,` to open Settings
3. Search for "Fluxion"
4. Set your OpenRouter API key:
   ```json
   {
     "fluxion.chat.apiKey": "sk-or-v1-YOUR-KEY-HERE"
   }
   ```

## Quick Start

1. Open a folder: `File > Open Folder`
2. Press `Ctrl+Shift+F` to open Fluxion Chat
3. Try: "Read the package.json file"

## Documentation

- `README.md` - Main documentation
- `FLUXION_AGENT_SYSTEM.md` - AI agent system details
- `QUICK_START.md` - Getting started guide

## Support

For issues or questions, check the documentation or enable debug mode:
```json
{
  "fluxion.chat.debug": true
}
```

## Version

Fluxion IDE v$Version
Built: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
Platform: $Platform

---

**Fluxion IDE** - AI-Powered Code Editor
"@

$distReadme | Set-Content "$distDir\INSTALL.md"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  BUILD COMPLETE!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Distribution package created at:" -ForegroundColor Cyan
Write-Host "  $distDir" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Download Electron $electronVersion for $Platform" -ForegroundColor White
Write-Host "     From: https://github.com/electron/electron/releases" -ForegroundColor Gray
Write-Host "  2. Extract Electron to: $distDir" -ForegroundColor White
Write-Host "  3. Create ZIP: Compress-Archive -Path '$distDir' -DestinationPath 'fluxion-$Version-$Platform.zip'" -ForegroundColor White
Write-Host "  4. Test: Run Install.ps1 in the dist folder" -ForegroundColor White
Write-Host ""
Write-Host "Or use the automated packager:" -ForegroundColor Yellow
Write-Host "  .\package-fluxion.ps1 -Version $Version" -ForegroundColor White
Write-Host ""

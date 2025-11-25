# Fluxion Quick Test Script (PowerShell)
# This script helps you quickly test the Fluxion agent system

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FLUXION AI - Quick Test Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if API key is set
if (-not $env:OPENROUTER_API_KEY) {
    Write-Host "[ERROR] OpenRouter API key not set!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please set your API key first:" -ForegroundColor Yellow
    Write-Host '  $env:OPENROUTER_API_KEY="sk-or-v1-YOUR-KEY-HERE"' -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Or add it to this script." -ForegroundColor Yellow
    Write-Host ""
    
    # Prompt for API key
    $apiKey = Read-Host "Enter your OpenRouter API key (or press Enter to exit)"
    if ($apiKey) {
        $env:OPENROUTER_API_KEY = $apiKey
        Write-Host ""
        Write-Host "[INFO] API key set for this session" -ForegroundColor Green
        Write-Host ""
    } else {
        exit 1
    }
}

$maskedKey = $env:OPENROUTER_API_KEY.Substring(0, [Math]::Min(20, $env:OPENROUTER_API_KEY.Length))
Write-Host "[INFO] API Key: $maskedKey..." -ForegroundColor Green
Write-Host ""

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "[INFO] Node.js version: $nodeVersion" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "[ERROR] Node.js not found!" -ForegroundColor Red
    Write-Host "Please install Node.js 24.x from https://nodejs.org" -ForegroundColor Yellow
    Write-Host ""
    pause
    exit 1
}

# Check if we're in the right directory
if (-not (Test-Path "test-fluxion-agent.js")) {
    Write-Host "[ERROR] test-fluxion-agent.js not found!" -ForegroundColor Red
    Write-Host "Please run this script from the vscode directory." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Current directory: $(Get-Location)" -ForegroundColor Yellow
    Write-Host ""
    pause
    exit 1
}

Write-Host "[INFO] Running Fluxion Agent Tests..." -ForegroundColor Cyan
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Run the test
node test-fluxion-agent.js

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  [SUCCESS] All tests passed!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Run: npm run watch" -ForegroundColor Yellow
    Write-Host "  2. In new terminal: .\scripts\code.bat" -ForegroundColor Yellow
    Write-Host "  3. Configure API key in VSCode settings" -ForegroundColor Yellow
    Write-Host "  4. Test the chat interface" -ForegroundColor Yellow
    Write-Host ""
    
    # Ask if user wants to start watch mode
    $response = Read-Host "Start watch mode now? (y/n)"
    if ($response -eq 'y' -or $response -eq 'Y') {
        Write-Host ""
        Write-Host "[INFO] Starting watch mode..." -ForegroundColor Cyan
        Write-Host "[INFO] Press Ctrl+C to stop" -ForegroundColor Yellow
        Write-Host ""
        npm run watch
    }
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "  [FAILED] Tests failed!" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Check the error messages above." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Common issues:" -ForegroundColor Cyan
    Write-Host "  - Invalid API key" -ForegroundColor Yellow
    Write-Host "  - Network connection" -ForegroundColor Yellow
    Write-Host "  - API rate limits" -ForegroundColor Yellow
    Write-Host "  - Insufficient API credits" -ForegroundColor Yellow
    Write-Host ""
}

Write-Host ""
Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

@echo off
REM Fluxion Quick Test Script
REM This script helps you quickly test the Fluxion agent system

echo.
echo ========================================
echo   FLUXION AI - Quick Test Script
echo ========================================
echo.

REM Check if API key is set
if "%OPENROUTER_API_KEY%"=="" (
    echo [ERROR] OpenRouter API key not set!
    echo.
    echo Please set your API key first:
    echo   set OPENROUTER_API_KEY=sk-or-v1-YOUR-KEY-HERE
    echo.
    echo Or edit this script and add it below.
    echo.
    pause
    exit /b 1
)

echo [INFO] API Key: %OPENROUTER_API_KEY:~0,20%...
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js not found!
    echo Please install Node.js 24.x from https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo [INFO] Node.js version:
node --version
echo.

REM Check if we're in the right directory
if not exist "test-fluxion-agent.js" (
    echo [ERROR] test-fluxion-agent.js not found!
    echo Please run this script from the vscode directory.
    echo.
    pause
    exit /b 1
)

echo [INFO] Running Fluxion Agent Tests...
echo.
echo ========================================
echo.

REM Run the test
node test-fluxion-agent.js

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo   [SUCCESS] All tests passed!
    echo ========================================
    echo.
    echo Next steps:
    echo   1. Run: npm run watch
    echo   2. In new terminal: .\scripts\code.bat
    echo   3. Configure API key in VSCode settings
    echo   4. Test the chat interface
    echo.
) else (
    echo.
    echo ========================================
    echo   [FAILED] Tests failed!
    echo ========================================
    echo.
    echo Check the error messages above.
    echo Common issues:
    echo   - Invalid API key
    echo   - Network connection
    echo   - API rate limits
    echo.
)

pause

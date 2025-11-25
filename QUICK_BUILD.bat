@echo off
REM Fluxion IDE - Quick Build
REM This builds the application without Electron packaging

echo.
echo ========================================
echo   FLUXION IDE - Quick Build
echo ========================================
echo.
echo This will compile Fluxion but won't package it.
echo Use this for development and testing.
echo.
pause

echo.
echo [1/3] Installing dependencies...
call npm install --ignore-scripts
if %ERRORLEVEL% NEQ 0 (
    echo Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [2/3] Compiling TypeScript...
echo This may take 5-10 minutes...
call npm run compile
if %ERRORLEVEL% NEQ 0 (
    echo Compilation had errors (this is often OK)
)

echo.
echo [3/3] Starting watch mode...
echo.
echo To test Fluxion:
echo   1. Keep this window open
echo   2. Open a new terminal
echo   3. Run: .\scripts\code.bat
echo.
echo Press Ctrl+C to stop watch mode
echo.

call npm run watch

pause

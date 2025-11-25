@echo off
REM Fluxion IDE - One-Click Builder
REM This script builds a complete, distributable Fluxion IDE

echo.
echo ========================================
echo   FLUXION IDE - One-Click Builder
echo ========================================
echo.
echo This will build a complete, distributable
echo Fluxion IDE that users can download and install.
echo.
echo Estimated time: 10-20 minutes
echo Required disk space: ~2 GB
echo.
pause

echo.
echo Starting build process...
echo.

REM Run the PowerShell packager
powershell -ExecutionPolicy Bypass -File package-fluxion.ps1

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo   BUILD SUCCESSFUL!
    echo ========================================
    echo.
    echo Your distributable Fluxion IDE is ready!
    echo.
    echo Look for: fluxion-*.zip
    echo.
    echo Users can:
    echo   1. Download the ZIP file
    echo   2. Extract it anywhere
    echo   3. Run Fluxion.exe
    echo   4. Start coding with AI!
    echo.
) else (
    echo.
    echo ========================================
    echo   BUILD FAILED
    echo ========================================
    echo.
    echo Check the error messages above.
    echo.
    echo Common fixes:
    echo   - Run: npm install --ignore-scripts
    echo   - Check internet connection
    echo   - Run as Administrator
    echo.
)

pause

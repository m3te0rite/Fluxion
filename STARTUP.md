# Startup Guide

This document explains how to set up, run, build, and install the Fluxion IDE.

## Prerequisites

- Node.js 16+
- npm or yarn
- Optional (for AI chat): an OpenRouter API key
- Optional (for Git features): Git installed and available on your PATH

## Clone and Install

```bash
git clone https://github.com/your-username/fluxion.git
cd fluxion
npm install
```

## Run in Development

This command starts two processes: the React development server and the Electron shell.

```bash
npm run dev
```

- React: http://localhost:3000
- Internal backend (auto-started by Electron): http://localhost:3001

## Build a Production Package

```bash
npm run dist
```

The output installer/binaries will be created in the `release/` folder.

### Install on Windows (pinnable app)

1. Run `npm run dist` to generate an installer under `release/`.
2. Double‑click the generated `Fluxion Setup *.exe` in `release/` to install.
3. Open Fluxion from the Start Menu; right‑click the taskbar icon and choose "Pin to taskbar".

Notes:
- The app uses a stable AppUserModelID (`com.fluxion.ide`) so taskbar pinning works reliably.
- For a custom icon, place `assets/icon.ico` and build again.

## Available Scripts

- `npm run dev` - Start development (React + Electron)
- `npm run build` - Build the React app only
- `npm run dist` - Build everything and create installers via electron-builder
- `npm test` - Run tests

## First-time Configuration (AI Chat)

1. Open the app.
2. Click "AI Config" in the status bar or the welcome screen.
3. Enter your OpenRouter API key.
4. Pick a model (Qwen 2.5 72B, Claude 3.5 Sonnet, GPT‑4o, etc.).

## Tips

- Use the Explorer to open a folder; the terminal runs in that folder by default.
- The Git panel appears when the open folder is a Git repository and Git is available on PATH.
- On Windows, terminal commands run via `cmd.exe /c`; on macOS/Linux, `/bin/bash -c`.

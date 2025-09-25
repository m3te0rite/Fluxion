# App Icon for Windows

Place your branded Windows icon file at:

- `assets/icon.ico`

Requirements:
- Use a multi-size ICO (e.g., 16, 24, 32, 48, 64, 128, 256 px) for best results.
- Keep the filename exactly `icon.ico` (matches `package.json` build.win.icon).

How it’s used:
- Electron Builder uses this icon for the Windows executable, installer, and taskbar.
- We set a stable AppUserModelID (`com.fluxion.ide`) so the taskbar pins correctly.

Build steps:
1. Put your `icon.ico` in this folder.
2. Run `npm run dist` (this runs a React build and packages the Electron app).
3. Install the generated `Fluxion Setup *.exe` from `dist/`.
4. Launch from Start Menu and pin it to the taskbar.

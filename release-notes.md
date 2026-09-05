# Version 1.1.3 Release

## ✨ New Features
- **Custom Logo Support**: You can now attach a custom logo (PNG, JPG, SVG, WebP) in the Settings panel. This logo will automatically be embedded at the top of your exported PDF bills!

## 🐛 Bug Fixes & Improvements
- **Dashboard Chart Fix**: Resolved an issue where the Recharts container threw width/height `-1` warnings in the console.
- **Hook Rules Fix**: Safely reorganized React hooks in the `BillEditor` to resolve strict linter warnings.
- **Electron Cache**: Disabled the GPU shader disk cache to prevent "Access is denied" cache warnings on Windows startup.
- **TypeScript Fixes**: Cleaned up strict typings across the IPC boundary in `main.ts` and `preload.ts`.

## 🚀 Automation
- Added GitHub Actions pipeline for automated `electron-builder` releases.

# Changelog

All notable changes to **WorkBills — Weekly Work Billing** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-12-07

### Added
- **Tauri v2 Native Desktop Backend (`src-tauri/`)**: Lightweight Rust + WebView2 desktop runtime replacing Electron, with NSIS (`.exe`), MSI (`.msi`), and standalone Portable (`.exe`) Windows artifacts (~4.6 MB setup vs ~100+ MB Electron) and embedded WebView2 Evergreen Bootstrapper.
- **Orven Design System (Obsidian Dark & Alabaster Light)**: Complete UI/UX redesign with borderless tonal cards, Satin Pearl & Glass buttons, Comfortable / Compact density (`Ctrl+Shift+D`), custom `OrvenSelect`, `OrvenDatePicker`, `OrvenDialog`, `ConfirmModal`, and native right-click desktop context menus.
- **UI Zoom Controls & Shortcuts (`75%–150%`)**: Dedicated zoom controls in Settings (`-`, preset selector, `+`, `Reset`), global keyboard shortcuts (`Ctrl++`, `Ctrl+-`, `Ctrl+0`), `Ctrl + Mouse Wheel` zooming, Command Palette entries, and persistence in `settings.json`.
- **Keyboard Shortcuts Reference**: Added a dedicated shortcuts reference card in Settings.
- **Command Palette (`Ctrl+K` / `/`)**: Instant fuzzy search across bills, invoice numbers, tasks, navigation, and workspace controls.
- **Scrollable Earnings Trajectory & Deliverables Mix**: Horizontally scrollable bar chart showing all bills chronologically with a sticky Y-axis and mouse-wheel scrolling, paired with a case-insensitive **Deliverables Mix** donut ring chart.
- **Inline Math Evaluation**: Safe recursive-descent math parser (`src/utils/mathEval.ts`) supporting expressions like `50 * 1.5` in task cost inputs with live `FormulaBadge` previews.
- **Windows 11 Fluent Brand Icon**: Redesigned 5-layer Fluent SVG artwork (`public/logo.svg`) and multi-resolution icon generator (`npm run icons`) covering web, PWA manifest, shortcuts, and Windows installers.
- **Zero-Install Local Launcher**: Added `Launch WorkBills.vbs`, `scripts/launch-workbills.ps1`, and local Node/Vite filesystem backend (`local-backend/`) for running a chromeless desktop app window directly from source.
- **Undoable Bill Deletion**: Toast notification with one-click Undo restoration after deleting a bill.
- **Modular Documentation**: Split technical reference into `docs/ADVANCED.md`, `docs/DEPENDENCIES.md`, `CHANGELOG.md`, and automated GitHub Release notes (`release-notes.md`).

### Changed
- **Storage Continuity**: Preserved `%APPDATA%\weekly-work-billing\settings.json` and `bill-*.json` format so existing v1.x bills and custom synced folders load immediately with zero migration.
- **Export Settings**: Exposed all three invoice themes (`Modern`, `Minimalist`, `Corporate`) directly in Settings alongside live custom logo previews.
- **Task Editor**: Rebuilt inside portaled `OrvenDialog` with recessed `OrvenSubpanel` sections, theme-aware Quill link tooltips, and independent Escape handling for nested confirmation dialogs.
- **GitHub Actions Release Pipeline**: Migrated `.github/workflows/release.yml` from `electron-builder` to `tauri-apps/tauri-action@v0` with automated lint verification, full `release-notes.md` publishing, and portable `.exe` upload.

### Removed
- Removed Electron runtime (`electron/`, `dist-electron/`, `electron-builder`), legacy UI component files, and leftover debug/log artifacts.

---

## [1.3.0] - 2026-03-19

### Added
- Automated GitHub Release workflow via GitHub Actions on `v*` tags.
- Enhanced PDF and HTML bill export handling in Electron main process.

### Fixed
- Resolved release automation asset conflict during tag publishing.

---

## [1.1.3] - 2026-03-18

### Changed
- Added custom release notes support (`release-notes.md`) for Electron Windows builds.

---

## [1.1.2] - 2026-03-17

### Added
- Initial Windows NSIS release of Weekly Work Billing (Electron + React + Tailwind CSS) with weekly bill management, itemized task costs, custom storage directory support, and HTML/PDF export.

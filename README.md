# WorkBills — Weekly Work Billing

[![Version](https://img.shields.io/badge/version-2.0.0-10b981?style=flat-square)](CHANGELOG.md)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0ea5e9?style=flat-square)](https://github.com/joyalsiby/Weekly-Billing-App/releases)
[![Runtime](https://img.shields.io/badge/runtime-Tauri%20v2%20%2B%20React%2018-6366f1?style=flat-square)](docs/ADVANCED.md)

An offline-first Windows desktop application for tracking weekly deliverables, calculating itemized rates, analyzing revenue trends, and exporting client-ready **HTML** & **PDF** invoices — built with **Tauri v2 (Rust)**, **React 18**, **TypeScript**, and the **Orven Design System**.

---

## Highlights

- **Orven Design System (Obsidian Dark & Alabaster Light)**: Borderless tonal elevation, Satin Pearl & Glass controls, Comfortable / Compact row density (`Ctrl+Shift+D`), smooth UI Zoom (`75%–150%`), native desktop right-click menus, and a glassmorphic Command Palette (`Ctrl+K`).
- **Analytics Dashboard**: 4-card KPI strip (`Monthly Revenue`, `Filtered Revenue`, `Average Per Bill`, `Work Volume`), a horizontally scrollable **Earnings Trajectory** bar chart with sticky Y-axis covering every bill, and a **Deliverables Mix** donut breakdown.
- **Bill & Task Editor**: Drag-to-reorder tasks, theme-aware rich-text descriptions (`ReactQuill`), itemized cost lines with inline math (`50 * 1.5`, `120 / 2`), ClickUp & deliverable asset links, reusable task templates, custom calendar date picker, and unsaved-changes protection.
- **Client-Ready Exports**: Export invoices to **HTML** or **PDF** in 3 built-in styles (`Modern`, `Minimalist`, `Corporate`) with optional custom logo embedding, itemized cost tables, and ClickUp task links.
- **Lightweight Native Runtime**: Runs on **Tauri v2 + WebView2** (~4.6 MB installer vs ~100+ MB Electron) with full storage continuity for existing `%APPDATA%\weekly-work-billing` settings and cloud-synced bill folders (e.g., Proton Drive, OneDrive).

---

## Installation & Quick Start

### Option 1 — Download Windows Installer (Recommended)
Grab the latest release from the [GitHub Releases](https://github.com/joyalsiby/Weekly-Billing-App/releases) page:
- **`Weekly Work Billing_2.0.0_x64-setup.exe`** — Standard Windows NSIS installer (bundles Microsoft's WebView2 Evergreen Bootstrapper).
- **`Weekly Work Billing_2.0.0_x64_en-US.msi`** — Windows MSI package for machine-wide or managed installs.
- **`Weekly Work Billing_2.0.0_x64-portable.exe`** — Standalone portable executable (zero installation).

> **Upgrading from Electron v1.x?** Uninstall the previous `Weekly Work Billing` (v1.x) from **Windows Settings → Apps → Installed apps** before installing v2.0.0 so you don't end up with duplicate entries. Your settings (`%APPDATA%\weekly-work-billing\settings.json`) and bill folders are preserved automatically.

### Option 2 — Zero-Install Local Desktop Window (From Source)
Double-click **[Launch WorkBills.vbs](Launch%20WorkBills.vbs)** (after running `npm install` once) to launch WorkBills silently in a standalone, chromeless Windows app window backed by the local Vite/Node filesystem bridge (`http://localhost:1425`). Closing the window automatically shuts down the local server.

### Option 3 — Developer Mode
```powershell
# Install frontend dependencies
npm install

# Web / local-backend dev server (http://localhost:1425)
npm run dev

# Native Tauri v2 desktop dev mode (requires Rust + MSVC Build Tools)
npm run tauri dev

# Lint & production build
npm run lint
npm run build
npm run tauri build
```

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` or `/` | Open Command Palette |
| `Ctrl + +` / `Ctrl + =` | Zoom In (`+5%`, up to `150%`) |
| `Ctrl + -` | Zoom Out (`-5%`, down to `75%`) |
| `Ctrl + 0` | Reset UI Zoom to `100%` |
| `Ctrl + Scroll` | Zoom In / Out smoothly |
| `Ctrl + B` | Collapse / Expand Sidebar |
| `Ctrl + Shift + D` | Toggle Comfortable / Compact Density |
| `Ctrl + S` | Save Active Bill (in Editor) |
| `Ctrl + N` | Add New Task (in Editor) |

---

## Documentation

To keep this README concise, detailed technical documentation is organized into dedicated guides:

- **[Advanced Details & Architecture](docs/ADVANCED.md)** — Runtime architecture, JSON storage schema, HTML/PDF export pipeline, Orven design tokens, icon pipeline, zero-install launcher, and CI/CD release instructions.
- **[Dependencies](docs/DEPENDENCIES.md)** — Complete inventory of frontend packages, Rust/Tauri crates, system prerequisites, and GitHub Actions.
- **[Changelog](CHANGELOG.md)** — Full version-by-version history.
- **[Release Notes](release-notes.md)** — Highlights and upgrade notes for the current release (`v2.0.0`).

# WorkBills v2.0.0 — Orven Redesign & Tauri v2 Native Rewrite

A ground-up architectural and visual upgrade moving **WorkBills** from Electron (~100+ MB) to a fast, lightweight **Tauri v2 (Rust + WebView2)** Windows app (~4.6 MB installer) with the borderless **Orven Design System**.

---

## ✨ What's New

### 🎨 Orven Design System & Windows 11 Fluent Identity
- **Obsidian (Dark), Alabaster (Light) & System Themes**: Borderless tonal card hierarchy, Satin Pearl & Glass controls, and native right-click desktop context menus.
- **UI Zoom (`75%–150%`) & Row Density**: Adjust zoom smoothly via **Settings**, `Ctrl++` / `Ctrl+-` / `Ctrl+0`, or `Ctrl + Scroll`; toggle Comfortable / Compact density anytime with `Ctrl+Shift+D`.
- **Command Palette (`Ctrl+K` or `/`)**: Jump directly to any bill, task, view, or workspace action from the keyboard.
- **Windows 11 Fluent Brand Icon**: Redesigned 5-layer Fluent icon across the taskbar, window title bar, and Windows installers.

### ⚡ Native Tauri v2 Runtime
- **~95% Smaller Footprint**: Replaced Electron with native Tauri v2 (Rust + WebView2) for instant launch, minimal memory use, and clean shutdown.
- **Embedded WebView2 Bootstrapper**: Both installers include Microsoft's Evergreen Bootstrapper so Windows 10/11 PCs without WebView2 install it automatically.
- **Zero-Install Local Launcher**: Includes `Launch WorkBills.vbs` to run a standalone chromeless desktop window directly from source.

### 📊 Upgraded Analytics & Task Editing
- **Scrollable Earnings Trajectory**: Plots every bill chronologically with a sticky Y-axis, horizontal mouse-wheel scrolling, peak highlighting, and click-to-open navigation.
- **Deliverables Mix Donut Ring**: Case-insensitive revenue share breakdown across recurring deliverables.
- **Redesigned Task Editor**: Clean `OrvenDialog` modal, recessed subpanels, inline math in cost fields (`50 * 1.5`) with live `FormulaBadge` previews, drag-to-reorder tasks, saved task templates, and Undoable bill deletion.
- **Invoice Export**: Choose between `Modern`, `Minimalist`, and `Corporate` HTML & PDF styles with inline logo embedding.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`Weekly Work Billing_2.0.0_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`Weekly Work Billing_2.0.0_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`Weekly Work Billing_2.0.0_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

## 🔄 Upgrading from Electron v1.x

1. Uninstall the old **Weekly Work Billing (v1.x)** from **Windows Settings → Apps → Installed apps** before running the v2.0.0 installer (Electron and Tauri use different install folders, so uninstalling v1.x prevents duplicate entries).
2. **Your data is 100% safe**: `%APPDATA%\weekly-work-billing\settings.json` and any custom bill folders (e.g., Proton Drive / OneDrive) are untouched and automatically loaded by v2.0.0.

---

Full details in [CHANGELOG.md](CHANGELOG.md) and [docs/ADVANCED.md](docs/ADVANCED.md).

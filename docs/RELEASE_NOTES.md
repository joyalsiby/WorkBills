# WorkBills v2.1.100 — In-App Software Updates & Installer Downloader

WorkBills now checks GitHub Releases automatically, notifies you quietly when a new version arrives, and lets you download and launch the Windows installer directly from **Settings** with live progress — without leaving the app or disrupting offline work.

---

## ✨ What's New

### 🔄 Software Updates Tracker & In-App Downloader
- **Settings → Software Updates**: View your installed version, last-checked timestamp, and check for updates on demand with one click.
- **Silent Startup Checks**: Automatically checks GitHub Releases on launch when online (toggleable via **Check for Updates Automatically** in Settings; fails silently when offline).
- **Direct Download & Live Progress**: Pick your preferred Windows package (**NSIS Installer**, **MSI**, or **Standalone Portable**), download directly into your `Downloads` folder with a live Orven `SegmentedMeter` progress bar, inspect release highlights, reveal the file in Explorer, or click **Run Installer** (with unsaved-bill protection).
- **Subtle Navigation Awareness**: Shows a quiet emerald `Update` / `Ready` badge on **Settings** in the sidebar and adds **Check for Updates** to the Command Palette (`Ctrl+K`).

### 🎨 Brand & Repository Polish
- **Orven Obsidian Social Preview & README Banner**: Redesigned the pure-vector `1280×640` social preview to mirror the exact Orven Obsidian dashboard UI and promoted it to the `README.md` hero banner.
- **Cleaner Project Layout**: Consolidated build scripts under `scripts/`, release notes and media assets under `docs/`, and frontend helpers under `src/utils/`.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.1.100_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.1.100_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.1.100_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](../CHANGELOG.md) and [docs/ADVANCED.md](ADVANCED.md).

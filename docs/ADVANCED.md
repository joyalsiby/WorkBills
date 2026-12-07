# Advanced Details & Architecture

This document covers the internal architecture, storage contract, export pipeline, UI theming/scaling system, and release automation for **WorkBills**.

---

## 1. Runtime Architecture

WorkBills uses a unified frontend service layer (`src/services/backend.ts`) that adapts automatically to three execution environments:

```text
React 18 UI (src/)
   │
   ▼
backendService (src/services/backend.ts)
   ├── 1. Tauri v2 Native Runtime   ──▶ Rust IPC commands (src-tauri/src/lib.rs)
   ├── 2. Local Vite/Node Backend   ──▶ HTTP RPC at /__workbills/rpc (vite.config.ts + local-backend/server.mjs)
   └── 3. Standalone Browser Mode   ──▶ localStorage fallback (preview / sandbox)
```

### Native Tauri v2 Backend (`src-tauri/`)
- **Crate**: `src-tauri/src/lib.rs`
- **IPC Commands**:
  - `get_default_storage_path`, `get_settings`, `save_settings`
  - `get_history`, `save_bill`, `delete_bill`
  - `read_logo_data_uri` (reads PNG/JPG/SVG/WebP as base64 `data:` URI for preview & inline export embedding)
  - `write_text_file` (writes exported HTML safely)
  - `export_html_to_pdf` (invokes headless Microsoft Edge or Google Chrome with `CREATE_NO_WINDOW` to print vector PDFs cleanly without flashing a console window)
  - `download_update_asset`, `launch_downloaded_update`, `reveal_in_folder` (downloads verified GitHub Release installers into `Downloads` with live `update-download-progress` events, opens Explorer to the file, or launches the installer)
  - `force_close_window` (cooperates with `window-close-request` unsaved-changes guard)
- **Permissions**: Scoped via `src-tauri/capabilities/default.json` (`core:default`, `dialog:default`, `fs:default`, `opener:default`).
- **Single-Instance Enforcement**: Uses `tauri-plugin-single-instance` (registered first in `src-tauri/src/lib.rs`) so clicking a desktop or Start Menu shortcut while WorkBills is already running restores (if minimized) and focuses the existing main window instead of launching a duplicate window.

### Zero-Install Local Launcher (`Launch WorkBills.vbs`)
- `Launch WorkBills.vbs` invokes `scripts/launch-workbills.ps1` silently (no terminal window).
- Starts the Vite dev server on `http://localhost:1425` with the custom `workbillsLocalBackendPlugin` (`vite.config.ts`) delegating filesystem operations to `local-backend/server.mjs`.
- Native Windows folder/file/save dialogs in local-backend mode are driven by `local-backend/pick-dialog.ps1` using COM `IFileOpenDialog` and DPI-aware `TopMost` forms so dialogs always appear in the foreground.
- Opens Edge/Chrome in `--app=http://localhost:1425` mode with an isolated browser profile and stops the Vite process cleanly when the window exits.

---

## 2. Storage & Data Continuity

WorkBills stores app data cleanly under `%APPDATA%\WorkBills` and preserves full backwards compatibility with legacy `Weekly Work Billing` (Electron v1.x & early v2.0) installs:

- **Settings file**: `%APPDATA%\WorkBills\settings.json` *(auto-migrated from `%APPDATA%\weekly-work-billing\settings.json` on first launch if present)*
- **Default bills folder**: `%APPDATA%\WorkBills\bills\` *(auto-migrated from `%APPDATA%\weekly-work-billing\bills\` when empty)*
- **Custom storage folder**: Configurable in **Settings → Storage Folder** (works seamlessly with synced folders like Proton Drive, OneDrive, or Dropbox).
- **Bill file format**: One JSON file per bill (`bill-YYYY-MM-DD-<id>.json`).

### Settings Schema (`settings.json`)
```json
{
  "currencySymbol": "$",
  "storagePath": "C:\\Users\\...\\WeeklyBilling",
  "logoPath": "C:\\Users\\...\\logo.png",
  "theme": "dark",
  "density": "comfortable",
  "uiScale": 105,
  "autoCheckUpdates": true,
  "exportOptions": {
    "showTaskLinks": true,
    "showCostBreakdown": true,
    "themeStyle": "modern"
  },
  "taskTemplates": [
    { "name": "Weekly Report", "description": "<p>...</p>" }
  ]
}
```

### Bill Schema (`bill-*.json`)
```json
{
  "id": "1733500000000",
  "invoiceNumber": "INV-2026-0041",
  "date": "2026-12-13",
  "title": "Work Bill - December 13, 2026",
  "tasks": [
    {
      "id": "task-1",
      "name": "Weekly Content Delivery",
      "description": "<p>Rich HTML notes</p>",
      "clickupLink": "https://app.clickup.com/t/...",
      "assets": [{ "id": "a1", "name": "Figma", "url": "https://..." }],
      "costs": [{ "id": "c1", "label": "Design", "unitCost": 75, "quantity": 2 }]
    }
  ]
}
```

---

## 3. Export Pipeline (HTML & PDF)

Implemented in `src/utils/exportHtml.ts`:
- **3 Invoice Styles**:
  - `modern` — Clean contemporary cards & subtle accents
  - `minimalist` — Editorial high-contrast typography
  - `corporate` — Classic structured serif layout
- **Logo Embedding**: Custom logos are converted into inline base64 `data:` URIs so exported HTML files remain 100% self-contained.
- **PDF Rendering**:
  1. Primary path (Tauri / Local Backend): Generates the styled HTML and converts it via headless Edge/Chrome (`--print-to-pdf --print-to-pdf-no-header`) for crisp, selectable text and exact CSS layout.
  2. Automatic fallback: Pure JavaScript `jsPDF` + `jspdf-autotable` export when headless Chromium is unavailable.

---

## 4. Orven Design System, Density & UI Zoom

- **Tokens & Surface Hierarchy** (`src/index.css`, `src/components/ui/OrvenUI.tsx`):
  - **Orven Obsidian (Dark)**: Deep `#050608` canvas, `#090a0e` sidebar, `#12151c → #0e1017` borderless tonal surface cards, emerald accent highlights, and Satin Pearl primary buttons.
  - **Alabaster (Light)**: Clean `#f6f7f9` canvas, crisp `#ffffff` cards, high-contrast slate typography.
- **Density (`Comfortable` / `Compact`)**: Applied directly on `document.documentElement` (`<html>`) as `.app-density-comfortable` / `.app-density-compact` so portaled modals, selects, tooltips, and date pickers inherit exact CSS custom properties (`--fl-input-h`, `--fl-card-p`, `--fl-stack-gap`, etc.).
- **UI Zoom (`75%–150%`, 5% increments)**:
  - Scales `document.documentElement.style.fontSize` (`rem`-based layout) for crisp vector scaling without raster blur.
  - Controlled via Settings, `Ctrl++` / `Ctrl+-` / `Ctrl+0`, `Ctrl+Scroll`, Command Palette, or right-click **View** menu.
  - Persisted in both `settings.json` (`uiScale`) and `localStorage`.
- **Inline Math Evaluator** (`src/utils/mathEval.ts`):
  - Safe recursive-descent arithmetic parser (`+`, `-`, `*`, `/`, parentheses) — zero `eval()` / `Function()` usage — powering live `FormulaBadge` previews in Task cost fields.

---

## 5. Brand Icon Pipeline

Master artwork lives at `public/logo.svg` (5-layer Windows 11 Fluent icon). Regenerate every web, PWA, and Tauri/Windows installer icon with:

```powershell
npm run icons
```

`scripts/build-icons.mjs` (powered by `sharp`) renders:
- `public/logo.png`, `public/favicon.png`, `public/icon-192.png`
- `public/logo.ico`, `public/favicon.ico` (multi-resolution: `16, 24, 32, 48, 64, 128, 256 px`)
- `src-tauri/icons/icon.ico`, `icon.png`, `32x32.png`, `128x128.png`, `128x128@2x.png`, `StoreLogo.png`, and `Square*Logo.png`

---

## 6. Windows Installer & Release Pipeline

### Bundler Configuration (`src-tauri/tauri.conf.json`)
- **Targets**: `["msi", "nsis"]`
- **WebView2 Install Mode**: `embedBootstrapper` — embeds Microsoft's tiny Evergreen Bootstrapper (~1.7 MB) directly into both installers so PCs without WebView2 install it automatically while keeping installer sizes around **4.6–6.0 MB**.
- **Windows Sandbox Note**: Windows Sandbox clones the host's WebView2 registry key without exposing runnable binaries to `WDAGUtilityAccount`. If testing inside Windows Sandbox, install Microsoft's **Evergreen Standalone Installer (x64)** inside the sandbox once before launching.

### Automated GitHub Releases (`.github/workflows/release.yml`)
Pushing a semantic version tag (`v*`, e.g., `v2.0.0`) automatically triggers GitHub Actions on `windows-latest`:
1. Installs Node 20 dependencies (`npm ci`) and Rust stable (with `swatinem/rust-cache@v2`).
2. Runs `npm run lint` to guard code quality.
3. Reads `docs/RELEASE_NOTES.md` as the GitHub Release body.
4. Builds and publishes the **NSIS `.exe`** and **`.msi`** installers via `tauri-apps/tauri-action@v0`.
5. Uploads the standalone **Portable `.exe`** (`WorkBills_<version>_x64-portable.exe`) to the same GitHub Release.

### Cutting a New Release
WorkBills uses `MAJOR.MINOR.PPP` (a 3-digit SemVer-compatible patch number starting from baseline `100`):
- **`+1`** (`2.0.101`): Small fix, polish, or docs tweak
- **`+10`** (`2.0.110`): Notable bugfix or focused UX improvement
- **`+100`** (`2.0.200`): Significant multi-fix maintenance update
- **`+0.1.0`** (`2.1.100`): New feature release
- **`+1.0.0`** (`3.0.100`): Major architecture or breaking release

Steps:
1. Bump `"version"` in `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml` (plus installer filenames in `README.md` / `docs/RELEASE_NOTES.md`).
2. Update `CHANGELOG.md` and `docs/RELEASE_NOTES.md`.
3. Commit and merge into `main`.
4. Tag and push:
   ```powershell
   git tag v2.0.110
   git push origin main --tags
   ```

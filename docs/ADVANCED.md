# Advanced Details & Architecture

This document covers the internal architecture, storage contract, export pipeline, UI theming/scaling system, and release automation for **WorkBills** *(an open-source, vibe-coded Windows app designed and directed by [Joyal Siby](https://joyalsiby.com))*.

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
- **Crates & Modules**: `src-tauri/src/lib.rs`, `src-tauri/src/db.rs` (bundled `rusqlite`)
- **IPC Commands**:
  - `get_default_storage_path`, `get_settings`, `save_settings` (machine-local UI & path preferences in `%APPDATA%\WorkBills\settings.json`)
  - `get_workspace_data`, `save_workspace_prefs` (loads/saves `workbills.db` business preferences, clients, and bills; auto-migrates legacy `bill-*.json` files)
  - `export_workspace_backup`, `import_workspace_backup` (portable full-workspace JSON backup export & import)
  - `get_history`, `save_bill`, `delete_bill` (ACID SQLite bill operations)
  - `read_logo_data_uri` (reads PNG/JPG/SVG/WebP as base64 `data:` URI for preview & inline export embedding)
  - `write_text_file` (writes exported HTML safely)
  - `export_html_to_pdf` (invokes headless Microsoft Edge or Google Chrome with `CREATE_NO_WINDOW` to print vector PDFs cleanly without flashing a console window)
  - `fetch_latest_release`, `download_update_asset`, `launch_downloaded_update`, `reveal_in_folder` (checks for updates via zero-rate-limit static `latest.json` CDN manifest → GitHub API → `/releases/latest` redirect fallback, downloads verified GitHub Release installers silently or on demand into `Downloads` with live `update-download-progress` events and instant reuse of already-downloaded size-matched files, opens Explorer to exported/downloaded files, or launches the installer)
  - `force_close_window` (cooperates with `window-close-request` unsaved-changes guard)
- **Permissions**: Scoped via `src-tauri/capabilities/default.json` (`core:default`, `dialog:default`, `fs:default`, `opener:default`).
- **Single-Instance Enforcement**: Uses `tauri-plugin-single-instance` (registered first in `src-tauri/src/lib.rs`) so clicking a desktop or Start Menu shortcut while WorkBills is already running restores (if minimized) and focuses the existing main window instead of launching a duplicate window.

### Zero-Install Local Launcher (`Launch WorkBills.vbs`)
- `Launch WorkBills.vbs` invokes `scripts/launch-workbills.ps1` silently (no terminal window).
- Starts the Vite dev server on `http://localhost:1425` with the custom `workbillsLocalBackendPlugin` (`vite.config.ts`) delegating SQLite and filesystem operations to `local-backend/server.mjs` and `local-backend/db.mjs` (`node:sqlite`, sharing the exact same schema as `src-tauri/src/db.rs`).
- Native Windows folder/file/save/JSON dialogs in local-backend mode are driven by `local-backend/pick-dialog.ps1` using COM `IFileOpenDialog` and DPI-aware `TopMost` forms so dialogs always appear in the foreground.
- Opens Edge/Chrome in `--app=http://localhost:1425` mode with an isolated browser profile and stops the Vite process cleanly when the window exits.

---

## 2. Storage, SQLite Workspace & Data Continuity

WorkBills cleanly separates machine-local app preferences from portable workspace/business data:

- **Machine-local app preferences**: `%APPDATA%\WorkBills\settings.json` *(stores only `storagePath`, `logoPath`, `theme`, `density`, `uiScale`, `autoCheckUpdates`, `autoDownloadUpdates`; auto-migrated from legacy `%APPDATA%\weekly-work-billing\settings.json` on first launch if present)*
- **Portable SQLite workspace database**: `<Storage Folder>\workbills.db` *(default: `%APPDATA%\WorkBills\bills\workbills.db`; configurable to any synced folder such as Proton Drive, OneDrive, or Dropbox)*
- **Cloud-sync safety**: Configured with `PRAGMA journal_mode = DELETE`, `synchronous = FULL`, `foreign_keys = ON`, and `busy_timeout = 5000` — ensuring a single self-contained `.db` file at rest with zero lingering `-wal` / `-shm` sidecar files.
- **Zero-risk automatic migration**: On first load of a folder containing legacy `bill-*.json` files, WorkBills imports all bills and legacy business settings inside an ACID SQLite transaction, then safely archives the original JSON files into `<Storage Folder>\legacy-json-backup\`.
- **Portable JSON backups**: **Settings → Storage Folder & SQLite Database** includes one-click **Export JSON Backup** (`workbills-backup-YYYY-MM-DD.json`) and **Import JSON** (supports full backup bundles, arrays of bills, or single legacy `bill-*.json` files).

### SQLite Tables (`workbills.db`)
- **`workspace_meta`**: Key-value JSON store for `schema_version`, `currency_symbol`, `default_client_id`, `billing_schedule`, `sender_profile`, `invoice_numbering` (including high-water `sequenceCounters`), `invoice_defaults`, `export_options`, and full-blueprint `task_templates` (`id`, `name`, `description`, `costs`, `assets`).
- **`clients`**: Relational client directory (`id`, `name`, `code`, `contact_name`, `email`, `phone`, `address`, `tax_id`, `default_currency_symbol`, `default_billing_cycle`, `default_payment_terms_days`, `notes`, `sort_order`).
- **`bills`**: Indexed bill ledger (`id`, `invoice_number`, `date`, `due_date`, `billing_cycle`, `period_start`, `period_end`, `title`, `title_customized`, `status`, `paid_at`, `po_number`, `client_id`, `client_snapshot_json`, `currency_symbol`, `discount_type`, `discount_value`, `tax_label`, `tax_rate`, `payment_instructions`, `notes`, `tasks_json`).

### App Preferences Schema (`settings.json`)
```json
{
  "storagePath": "C:\\Users\\...\\WorkBills",
  "logoPath": "C:\\Users\\...\\logo.png",
  "theme": "dark",
  "density": "comfortable",
  "uiScale": 105,
  "autoCheckUpdates": true,
  "autoDownloadUpdates": true
}
```

### Bill Object Shape (JSON Backup / Runtime)
```json
{
  "id": "1733500000000",
  "invoiceNumber": "INV-2026-0048",
  "date": "2026-12-13T12:00:00.000Z",
  "dueDate": "2026-12-20",
  "billingCycle": "weekly",
  "periodStart": "2026-12-06",
  "periodEnd": "2026-12-12",
  "title": "Invoice INV-2026-0048 - Acme Corp",
  "status": "draft",
  "poNumber": "PO-884",
  "clientId": "cli-1",
  "client": { "name": "Acme Corp", "code": "ACME", "email": "billing@acme.com" },
  "discountType": "percent",
  "discountValue": 0,
  "taxLabel": "Tax",
  "taxRate": 0,
  "tasks": [
    {
      "id": "task-1",
      "name": "Weekly Content Delivery",
      "description": "<p>Rich HTML &amp; Markdown notes</p>",
      "assets": [{ "id": "a1", "name": "Figma", "url": "https://..." }],
      "costs": [{ "id": "c1", "label": "Design", "unitCost": 75, "quantity": 2, "unit": "hrs" }]
    }
  ]
}
```

---

## 3. Export Pipeline (HTML & PDF)

Implemented in `src/utils/exportHtml.ts` and `src/components/InvoicePreviewModal.tsx`:
- **3 Invoice Styles**:
  - `modern` — Clean emerald accent bar, soft table header & tinted `Amount Due` panel
  - `minimalist` — Editorial high-contrast typography with hairline rules
  - `corporate` — Professional navy layout with details grid & solid total bar
- **Standard Invoice Layout & 14 Granular Visibility Toggles**: Header with logo + sender (`From`) on the left and `Invoice` title + number on the right; `Bill To` paired with the invoice details table (`Invoice Date`, `Due Date`, `Service Period`, `Billing Cycle`, `PO / Ref #`); a single line-items table grouped by task with clearly separated **Attachments** chips (subtotal only for multi-line tasks); structured `Subtotal / Discount / Tax / Amount Due` summary; Payment Details & Notes; A4 `@page` sizing, repeating table headers and print guards; and live in-app preview.
- **Client Snapshot Refresh**: Bills keep a frozen `Bill To` snapshot; `isClientSnapshotOutdated` (`src/utils/invoiceMeta.ts`) detects when the saved client has newer details so the editor and Live Preview can offer a one-click update.
- **Smart Export Filenames**: Automatically names exported files from the invoice number and client (e.g., `INV-2026-0048_Acme-Corp.pdf`).
- **Logo Embedding**: Custom logos are converted into inline base64 `data:` URIs so exported HTML files remain 100% self-contained.
- **PDF Rendering**:
  1. Primary path (Tauri / Local Backend): Generates the styled HTML and converts it via headless Edge/Chrome (`--print-to-pdf --no-pdf-header-footer`) for crisp, selectable text and exact CSS layout.
  2. Automatic fallback: Pure JavaScript `jsPDF` + `jspdf-autotable` export when headless Chromium is unavailable.

---

## 4. Orven Design System, Density & UI Zoom

- **Tokens & Surface Hierarchy** (`src/index.css`, `src/components/ui/OrvenUI.tsx`):
  - **Orven Obsidian (Dark)**: Deep `#050608` canvas, `#090a0e` sidebar, `#12151c → #0e1017` borderless tonal surface cards, emerald accent highlights, and Satin Pearl primary buttons.
  - **Alabaster (Light)**: Clean `#f6f7f9` canvas, crisp `#ffffff` cards, high-contrast slate typography.
- **Density (`Comfortable` / `Compact`)**: Applied directly on `document.documentElement` (`<html>`) as `.app-density-comfortable` / `.app-density-compact` so portaled modals, selects, tooltips, and date pickers inherit exact CSS custom properties (`--ctrl-height`, `--panel-pad`, `--panel-gap`, etc.).
- **UI Zoom (`75%–150%`, 5% increments)**:
  - Scales `document.documentElement.style.fontSize` (`rem`-based layout) for crisp vector scaling without raster blur.
  - Controlled via Settings, `Ctrl++` / `Ctrl+-` / `Ctrl+0`, `Ctrl+Scroll`, Command Palette, or right-click **View** menu.
  - Persisted in both `settings.json` (`uiScale`) and `localStorage`.
- **Orven Motion System** (`src/utils/motion.ts`, `src/main.tsx`):
  - Shared desktop-native curves (`ORVEN_EASE`, `ORVEN_SPRING`, `ORVEN_COLLAPSE`) wrapped in Framer Motion `<MotionConfig reducedMotion="user">` + CSS `@media (prefers-reduced-motion: reduce)` guards powering smooth view transitions, sliding sidebar & tab pills, enter/exit modals & popovers, `<OrvenCollapse>` drawers, and SVG chart transitions.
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
Pushing a semantic version tag (`v*`, e.g., `v2.4.110`) automatically triggers GitHub Actions on `windows-latest`:
1. Installs Node 22 LTS dependencies (`npm ci`) and Rust stable (with `swatinem/rust-cache@v2`).
2. Runs `npm run lint`, `npm test` (Node SQLite unit tests), `cargo clippy -- -D warnings`, and `cargo test` (Rust SQLite unit tests).
3. Reads `docs/RELEASE_NOTES.md` as the GitHub Release body.
4. Builds and publishes the **NSIS `.exe`** and **`.msi`** installers via `tauri-apps/tauri-action@v0`.
5. Uploads the standalone **Portable `.exe`** (`WorkBills_<version>_x64-portable.exe`) and static **`latest.json`** update manifest to the same GitHub Release.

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
   git tag v2.4.110
   git push origin main --tags
   ```

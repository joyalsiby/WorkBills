# WorkBills v2.2.100 — SQLite Workspace, Client Profiles, Flexible Billing Cycles & Professional Invoicing

WorkBills v2.2.100 is a major workflow and storage upgrade: all bills, clients, and business preferences now live in a single cloud-sync-safe SQLite database (`workbills.db`), paired with full client management, flexible Weekly/Monthly/Daily/Custom schedules, professional invoice standards, live in-app preview, and responsive split-screen support.

---

## ✨ What's New

### 🗄️ Cloud-Sync-Safe SQLite Storage & JSON Backups
- **Single-File Workspace Database (`workbills.db`)**: Bills, clients, sender profile, billing schedules, invoice numbering counters, defaults, and task templates are stored atomically in `<Storage Folder>\workbills.db` using `PRAGMA journal_mode = DELETE` (no lingering `-wal`/`-shm` sidecar files on Proton Drive, OneDrive, or Dropbox).
- **Clean Preference Split**: Machine-local UI preferences (`theme`, `density`, `uiScale`, `storagePath`, `logoPath`, `autoCheckUpdates`) stay in `%APPDATA%\WorkBills\settings.json`.
- **Zero-Risk Auto-Migration & Portable Backups**: Existing `bill-*.json` files are automatically imported into `workbills.db` on first load and safely archived in `legacy-json-backup/`. Export or import full human-readable JSON backups anytime from **Settings → Storage Folder & SQLite Database**.

### 👥 Clients, Business Profile & Flexible Billing Cycles
- **Client Directory & Inline Editing**: Manage saved clients in Settings or create, pick, and edit clients right inside **New Invoice** and **Bill Editor** — with Default Client auto-selection, optional per-client currency/cycle/terms, and frozen `Bill To` snapshots on historical bills.
- **Multi-Cycle Billing Schedules**: Choose **Weekly**, **Monthly** (auto-fitting shorter months), **Daily**, or **Custom** cycles with **Rolling (Same-Day)** or **Next-Day Billing** (e.g. Sunday-billed Sun–Sat service periods).
- **Your Business Profile (`From`)**: Add your studio/freelancer name, address, email, phone, website, and Tax ID to appear alongside `Bill To` in exported invoices.

### 🧾 Professional Invoicing Standards & Live Preview
- **Token-Based Invoice Numbering & Linked Titles**: Customize number patterns (`{PREFIX}-{YYYY}-{SEQ:4}`, client codes, Yearly/Monthly/Never resets) with a high-water sequence counter that never reuses deleted numbers, inline editable `Invoice #` with duplicate detection, auto-synced titles, and smart export filenames (`INV-2026-0041_ClientName.pdf`).
- **Due Dates, Statuses, Tax & Discount**: Track `Draft`, `Sent`, `Paid`, `Overdue`, and `Void` invoices with Paid/Pending Dashboard KPIs and History status filters; add Due Dates (Net 7/14/15/30/45/60), `%` or fixed Discounts, customizable Tax, PO / Ref #, Payment Instructions, Footer Notes, and optional Cost Item units (`hrs`, `days`, `qty`, `items`, `fixed`).
- **Live Invoice Preview & 15 Report Field Toggles**: Preview the exact rendered HTML/PDF invoice in-app, switch themes live, and toggle any of 15 individual report details (`Logo`, `From`, `Bill To`, `Invoice #`, `Invoice Date`, `Due Date`, `Service Period`, `Billing Cycle`, `PO #`, `Status Badge`, `Cost Breakdown`, `ClickUp Links`, `Assets`, `Payment Instructions`, `Notes & Terms`).

### 🎨 Responsive & Clean UI Polish
- **Full Split-Screen & Narrow Window Support**: Slide-over sidebar drawer below `768px`, auto-collapsed icon rail at `768px–1079px`, native window `minWidth: 420px`, and overflow-free editor grids.
- **Redesigned Recent Bills & Unified Typography**: Crisp 2-line Recent Bills list in the sidebar with status dots, matching borderless active pills, and clean sans-serif typography across the app and exports.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.2.100_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.2.100_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.2.100_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](../CHANGELOG.md) and [docs/ADVANCED.md](ADVANCED.md).

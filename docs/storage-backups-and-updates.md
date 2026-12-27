<div class="gh-nav">

[← Billing History, Search & Shortcuts](./history-and-workflows.md) · [Home](./README.md)

</div>

# Storage, Backups & Updates

WorkBills is designed from the ground up so **you own 100% of your financial data** in standard, transparent local files — with safe cloud-folder syncing, portable JSON backups, and one-click in-app updates.

---

## How WorkBills Stores Your Data

WorkBills separates machine-specific UI settings from portable workspace/business records:

![WorkBills Local-First and Cloud-Sync-Safe Storage Split](./images/diagram-storage-architecture.svg)

| File | Default Location | What's Stored |
| :--- | :--- | :--- |
| **`settings.json`** | `%APPDATA%\WorkBills\settings.json` | Machine-local UI preferences only: `storagePath`, `logoPath`, `theme`, `density`, `uiScale`, `autoCheckUpdates`, and `autoDownloadUpdates`. |
| **`workbills.db`** | `%APPDATA%\WorkBills\bills\workbills.db` *(or any custom folder)* | Portable SQLite database holding all bills, tasks, costs, clients, Business Profile, billing schedule, invoice numbering counters, export options, and full-blueprint task templates. |

---

## Cloud Folder Syncing (Proton Drive, OneDrive, Dropbox)

To sync your bills and clients across multiple Windows PCs:

1. Open **Settings → Storage & Updates**.
2. Click **Browse** under **Storage Folder & SQLite Database** and choose a folder inside **Proton Drive**, **OneDrive**, **Dropbox**, or **Syncthing**.
3. WorkBills immediately loads or initializes `workbills.db` in that folder.

### Why `workbills.db` Is Cloud-Sync Safe
Many SQLite apps use WAL mode, which leaves `-wal` and `-shm` sidecar files that cloud sync clients can desynchronize or corrupt. WorkBills explicitly configures SQLite with:
- `PRAGMA journal_mode = DELETE`
- `PRAGMA synchronous = FULL`
- `PRAGMA foreign_keys = ON`
- `PRAGMA busy_timeout = 5000`

At rest, your entire workspace is **one self-contained `workbills.db` file** with zero lingering sidecar files.

> **Best Practice:** Close WorkBills on PC A and wait a few seconds for your cloud drive to finish syncing before opening WorkBills on PC B so you never edit the same SQLite file simultaneously from two machines.

---

## Automatic Legacy JSON Migration

If you point WorkBills at a folder containing older `bill-*.json` files (from WorkBills v1.x / v2.0–v2.1):

- WorkBills automatically imports every bill inside a single ACID SQLite transaction on first load.
- All original JSON files are safely moved into `<Storage Folder>\legacy-json-backup\` — nothing is permanently deleted.

---

## Portable JSON Backups & Restore

In **Settings → Storage & Updates**, you can create or restore human-readable JSON archives at any time:

- **Export JSON Backup** — Writes a dated `workbills-backup-YYYY-MM-DD.json` containing all bills, clients, task templates, schedules, numbering counters, and workspace preferences, and displays a clickable path chip in the confirmation banner to open the backup file directly in Explorer.
- **Import JSON** — Accepts:
  - A full WorkBills JSON backup bundle (`workbills-backup-*.json`)
  - A JSON array of bill objects
  - A single legacy `bill-*.json` file
- **Merge-Safe Import** — Importing a partial backup **upserts** clients and bills cleanly without wiping existing clients already in your workspace.

Click **Show DB File** in Settings to highlight `workbills.db` directly in Windows File Explorer.

---

## Silent Auto-Updates & In-App Installer

WorkBills includes an offline-safe auto-updater powered by [GitHub Releases](https://github.com/joyalsiby/WorkBills/releases):

![WorkBills Silent Auto-Update Pipeline](./images/diagram-auto-updates.svg)

![WorkBills Storage and Software Updates Settings](./images/settings-storage-updates.png)

1. Open **Settings → Storage & Updates** (or press `Ctrl+K` → **Check for Updates**).
2. **Check for Updates Automatically** (`autoCheckUpdates`, enabled by default) checks for new releases via a zero-rate-limit static `latest.json` release manifest (with automatic `/releases/latest` redirect fallback) silently on launch, whenever your PC comes back online, and every 4 hours — with zero interruptions when offline and zero GitHub API rate-limit errors.
3. **Download Updates Silently in Background** (`autoDownloadUpdates`, enabled by default) automatically streams the recommended Windows installer atomically (`.part` → final file) into your Windows `Downloads` folder — or instantly reuses a verified, size-matched installer if already present.
4. Once downloaded, WorkBills displays a calm **Update Ready** pill in the top header bar, a `Ready` badge on **Settings**, and a confirmation banner with a one-click **Install Now** button plus a clickable file location chip.
5. You can also manually pick a different Windows package (**Windows Installer `.exe`**, **MSI `.msi`**, or **Standalone Portable `.exe`**), click **Run Installer** (WorkBills blocks launching the installer if you have unsaved edits in an active bill so you never lose work), or click **Show in Folder**.

---

## Troubleshooting & FAQ

### PDF export looks slightly different than Live Preview
WorkBills uses headless **Microsoft Edge** or **Google Chrome** for pixel-exact HTML-to-PDF export. If neither browser is installed (or blocked by enterprise policy), WorkBills falls back to its built-in `jsPDF` renderer. Installing Microsoft Edge restores exact HTML-to-PDF fidelity.

### Launching inside Windows Sandbox
Windows Sandbox clones the host's WebView2 registry keys without exposing runnable binaries to `WDAGUtilityAccount`. If testing WorkBills inside Windows Sandbox, install Microsoft's **WebView2 Evergreen Standalone Installer (x64)** inside the sandbox once before running WorkBills.

### Need deeper technical documentation?
- See [Architecture & Advanced Guide](./ADVANCED.md) for IPC commands, SQLite table schemas, and release pipelines.
- See [Dependencies](./DEPENDENCIES.md) for frontend packages and Rust crates.
- Report bugs or feature requests on [GitHub Issues](https://github.com/joyalsiby/WorkBills/issues).

<div class="gh-nav">

---

[← Billing History, Search & Shortcuts](./history-and-workflows.md) · [Home](./README.md)

</div>

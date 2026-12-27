<div class="gh-nav">

[Home](./README.md) · [Next: Dashboard & Revenue Analytics →](./dashboard-and-analytics.md)

</div>

# Getting Started & Installation

WorkBills is an **offline-first Windows desktop application** built with Tauri v2 (Rust + Microsoft Edge WebView2) and React 18. It requires no accounts, no subscriptions, and no cloud sign-in — every invoice, client, and business setting stays in a single local SQLite file (`workbills.db`).

---

## System Requirements

| Requirement | Details |
| :--- | :--- |
| **Operating System** | Windows 10 or Windows 11 (64-bit) |
| **WebView2 Runtime** | Preinstalled on Windows 11; automatically installed on Windows 10 via the embedded Evergreen Bootstrapper inside the `.exe` and `.msi` installers |
| **PDF Export Engine** *(optional)* | Microsoft Edge or Google Chrome for crisp headless vector PDFs (automatically falls back to built-in `jsPDF` if neither browser is present) |

---

## Installation Options

Download the latest release packages from [GitHub Releases](https://github.com/joyalsiby/WorkBills/releases/latest):

| Method | Artifact / Command | Best For |
| :--- | :--- | :--- |
| **Windows Installer** *(Recommended)* | `WorkBills_<version>_x64-setup.exe` | Standard per-user install with Start Menu & desktop shortcuts and embedded WebView2 Bootstrapper (~5 MB). |
| **MSI Package** | `WorkBills_<version>_x64_en-US.msi` | Machine-wide or IT-managed Windows deployments. |
| **Standalone Portable** | `WorkBills_<version>_x64-portable.exe` | Running directly from any folder or USB drive with zero installation. |
| **Zero-Install Local Window** | Clone repo, run `npm install`, then double-click [`Launch WorkBills.vbs`](https://github.com/joyalsiby/WorkBills/blob/main/Launch%20WorkBills.vbs) | Developers or power users running directly from source in a chromeless desktop window. |

> **Single-Instance Focus:** If WorkBills is already running, clicking the desktop or Start Menu shortcut restores and focuses your existing window instead of opening a duplicate instance.

---

## Upgrading from Legacy `Weekly Work Billing`

If you previously installed an older `v1.x` build named **Weekly Work Billing**:

1. Uninstall the old **Weekly Work Billing** entry from **Windows Settings → Apps → Installed apps** so you don't end up with two Start Menu entries.
2. Install **WorkBills** normally.
3. On first launch, WorkBills automatically migrates your `settings.json` and default `bills/` folder from `%APPDATA%\weekly-work-billing` to `%APPDATA%\WorkBills`.
4. Any legacy `bill-*.json` files inside your storage folder are imported inside a single SQLite transaction into `workbills.db` and safely archived into `<Storage Folder>\legacy-json-backup\`.

Custom synced folders (Proton Drive, OneDrive, Dropbox) are preserved untouched.

---

## First-Run 2-Minute Setup

Open **Settings** (organized into four focused categories: **Business & Billing**, **Branding & Exports**, **Appearance & Shortcuts**, and **Storage & Updates**) and **Library** (`Clients` & `Task Templates`) from the left sidebar to configure your workspace once:

1. **Storage & Updates** — Keep the default `%APPDATA%\WorkBills\bills` folder or click **Browse** to point WorkBills at a cloud-synced folder (such as Proton Drive or OneDrive). Auto-update checks and silent background downloads are enabled by default.
2. **Business & Billing** — Enter **Your Business Profile (From)**, pick your default **Billing Schedule & Cadence** (`Weekly`, `Monthly`, `Daily`, or `Custom`), customize invoice numbering, and set your default currency, payment terms, tax, and payment instructions.
3. **Clients & Task Templates (Library)** — Open **Clients** in the sidebar to add your client(s) and star a **Default Client**, and open **Task Templates** to save reusable deliverables with pre-built cost breakdowns and notes.
4. **Branding & Exports** — Choose your default invoice template (`Modern`, `Minimalist`, or `Corporate`), attach a custom PNG/JPG/SVG/WebP logo, and toggle which of the 14 report fields appear on exports.
5. **Appearance & Shortcuts** — Pick **Orven Obsidian (Dark)**, **Alabaster (Light)**, or **System Default**, choose **Comfortable** or **Compact** density, and adjust UI Zoom (`75%–150%`).

![WorkBills 4-Category Settings Hub](./images/settings-workspace.png)

---

## Your First Invoice in 3 Steps

![WorkBills End-to-End Billing Workflow](./images/diagram-invoice-workflow.svg)

1. Click **+ New Bill** in the top bar (or press `Ctrl+K` and choose **Create New Bill**).
2. Review the pre-filled client, billing cycle, invoice date, due date, and service period, then click **Create Invoice**.
3. Click **+ Add Task** (or press `Ctrl+N`), log deliverables and line-item rates, press `Ctrl+S` to save, and click **Preview** or **Export PDF**.

<div class="gh-nav">

---

[← Home](./README.md) · [Next: Dashboard & Revenue Analytics →](./dashboard-and-analytics.md)

</div>

<div align="center">

<a href="https://github.com/joyalsiby/WorkBills">
  <img src="docs/assets/social-preview.png" width="100%" alt="WorkBills — Work billing &amp; invoicing. Zero clutter." />
</a>

<br /><br />

**An offline-first Windows desktop app for logging deliverables, managing clients, calculating itemized rates, and exporting client-ready invoices.**<br />
No accounts · No subscriptions · Single-file SQLite (`workbills.db`) + JSON backups · ~5 MB native runtime

<br />

[![Download for Windows](https://img.shields.io/github/v/release/joyalsiby/WorkBills?style=for-the-badge&logo=windows11&logoColor=white&label=Download%20Windows&color=10B981)](https://github.com/joyalsiby/WorkBills/releases/latest)
&nbsp;
[![Portable & Local Options](https://img.shields.io/badge/Portable%20%26-Zero--Install-0EA5E9?style=for-the-badge&logo=windows11&logoColor=white)](#-install)

<br />

[![Release](https://img.shields.io/github/actions/workflow/status/joyalsiby/WorkBills/release.yml?style=flat-square&logo=githubactions&logoColor=white&label=release)](https://github.com/joyalsiby/WorkBills/actions)
[![Downloads](https://img.shields.io/github/downloads/joyalsiby/WorkBills/total?style=flat-square&logo=github&label=downloads&color=111111)](https://github.com/joyalsiby/WorkBills/releases)
[![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-0EA5E9?style=flat-square&logo=windows11&logoColor=white)](https://github.com/joyalsiby/WorkBills/releases/latest)
[![Runtime](https://img.shields.io/badge/Tauri%20v2-React%2018-6366F1?style=flat-square&logo=tauri&logoColor=white)](docs/ADVANCED.md)

[**📚 Docs Site**](https://workbills.joyalsiby.com/) &nbsp;·&nbsp; [**📖 User Handbook**](docs/README.md) &nbsp;·&nbsp; [**📘 GitHub Wiki**](https://github.com/joyalsiby/WorkBills/wiki) &nbsp;·&nbsp; [**🏗️ Architecture**](docs/ADVANCED.md) &nbsp;·&nbsp; [**📝 Changelog**](CHANGELOG.md) &nbsp;·&nbsp; [**🚀 Release Notes**](docs/RELEASE_NOTES.md) &nbsp;·&nbsp; [**🐞 Report an Issue**](https://github.com/joyalsiby/WorkBills/issues)

</div>

---

## 💡 How It Works

Spreadsheets get messy and invoicing SaaS tools lock your records behind monthly plans. **WorkBills keeps every bill structured, local, and ready to send in seconds.**

<table>
<tr>
<td align="center" width="33%">
<h3>🧾</h3>
<b>Log deliverables</b><br />
<sub>Add deliverables with rich/Markdown notes, inline links, and rate math like <code>50 * 1.5</code>.</sub>
</td>
<td align="center" width="33%">
<h3>📊</h3>
<b>Track your earnings</b><br />
<sub>Watch monthly revenue, bill averages, and deliverable share update automatically.</sub>
</td>
<td align="center" width="33%">
<h3>📄</h3>
<b>Export &amp; send</b><br />
<sub>Generate self-contained HTML or crisp vector PDF invoices with your custom logo.</sub>
</td>
</tr>
</table>

---

## 🖥️ Screenshots & Preview

<div align="center">

| Dashboard — Orven Obsidian (Dark) | Dashboard — Alabaster (Light) |
| :---: | :---: |
| <img src="docs/images/dashboard-dark.png" width="420" alt="WorkBills Dark Dashboard" /> | <img src="docs/images/dashboard-light.png" width="420" alt="WorkBills Light Dashboard" /> |

| Bill & Deliverables Editor | Task Editor & Inline Math |
| :---: | :---: |
| <img src="docs/images/bill-editor.png" width="420" alt="Bill and Deliverables Editor" /> | <img src="docs/images/task-editor.png" width="420" alt="Task Editor Modal" /> |

| Live Invoice Preview & 14 Field Toggles | Billing History & Status Filters |
| :---: | :---: |
| <img src="docs/images/invoice-preview.png" width="420" alt="Live Invoice Preview Modal" /> | <img src="docs/images/billing-history.png" width="420" alt="Billing History View" /> |

<details>
<summary><b>More screenshots (Clients Directory, Task Templates, Categorized Settings, New Bill &amp; Command Palette)</b></summary>
<br />

| Clients Directory (Library) | Task Templates with Cost Breakdowns |
| :---: | :---: |
| <img src="docs/images/clients-directory.png" width="420" alt="Clients Directory View" /> | <img src="docs/images/task-templates.png" width="420" alt="Task Templates Library View" /> |

| 4-Category Settings Hub | Storage, Backups &amp; Silent Auto-Updates |
| :---: | :---: |
| <img src="docs/images/settings-workspace.png" width="420" alt="Categorized Settings Hub" /> | <img src="docs/images/settings-storage-updates.png" width="420" alt="Storage and Auto-Updates Settings" /> |

| New Invoice / Work Bill Modal | Command Palette (`Ctrl+K`) |
| :---: | :---: |
| <img src="docs/images/new-bill-modal.png" width="420" alt="New Invoice Modal" /> | <img src="docs/images/command-palette.png" width="420" alt="Command Palette" /> |

| End-to-End Billing Workflow | Silent Auto-Update Pipeline |
| :---: | :---: |
| <img src="docs/images/diagram-invoice-workflow.svg" width="420" alt="End-to-End Workflow Diagram" /> | <img src="docs/images/diagram-auto-updates.svg" width="420" alt="Silent Auto-Update Pipeline Diagram" /> |

</details>

</div>

---

## 📚 Documentation

All end-user documentation is maintained from a single source in [`docs/`](docs/README.md) and published automatically across three channels:

- **Online Docs Site (GitHub Pages)**: [workbills.joyalsiby.com](https://workbills.joyalsiby.com/)
- **Repository Handbook**: [`docs/README.md`](docs/README.md) — [Getting Started](docs/getting-started.md) · [Dashboard](docs/dashboard-and-analytics.md) · [Bills & Tasks](docs/creating-and-editing-bills.md) · [Clients & Schedules](docs/clients-and-billing-cycles.md) · [Preview & Exports](docs/exporting-and-branding.md) · [History & Shortcuts](docs/history-and-workflows.md) · [Storage & Updates](docs/storage-backups-and-updates.md)
- **GitHub Wiki**: [WorkBills Wiki](https://github.com/joyalsiby/WorkBills/wiki)

---

## ✨ Highlights

<table>
<tr>
<td width="50%" valign="top">

#### 🎨 Responsive Orven Design System & Motion
Obsidian Dark, Alabaster Light, and System themes with borderless tonal surfaces, fluid app-wide spring & crossfade animations (`prefers-reduced-motion` aware), 4-category Settings Hub, Comfortable / Compact density (`Ctrl+Shift+D`), UI Zoom (`75%–150%`), and native right-click menus.

</td>
<td width="50%" valign="top">

#### 📊 Revenue, Status & Mix Analytics
4-card KPI strip with Paid/Pending/Overdue tracking, a horizontally scrollable **Earnings Trajectory** bar chart with a sticky Y-axis covering every bill, and a case-insensitive **Deliverables Mix** donut chart.

</td>
</tr>
<tr>
<td width="50%" valign="top">

#### 🧾 Library (`Clients` & `Task Templates`) & Smart Editor
Dedicated **Clients Directory** with `Bill To` snapshots & billed stats, full-blueprint **Task Templates** (notes, cost breakdowns & assets), **Weekly / Monthly / Daily / Custom** schedules, token-based invoice numbering, Due Dates, Tax/Discount, inline cost math (`50 * 1.5`), and unit labels.

</td>
<td width="50%" valign="top">

#### 📄 Live Preview, Exports & Instant File Access
Preview invoices live in-app, toggle any of 14 report fields, export **Modern**, **Minimalist**, or **Corporate** HTML/PDF with standout attachment chips & smart filenames, and click the exported file location directly in the confirmation banner to open it in File Explorer.

</td>
</tr>
<tr>
<td width="50%" valign="top">

#### ⌨️ Keyboard-First Workflow
Glassmorphic Command Palette (`Ctrl+K`), instant zoom & density shortcuts, undoable bill deletion, duplicate invoice # guards, and unsaved-changes protection.

</td>
<td width="50%" valign="top">

#### ⚡ Native Runtime, SQLite & Silent Auto-Updates
Built on **Tauri v2 (Rust + WebView2)** with a single cloud-sync-safe **`workbills.db`** SQLite file (`DELETE` journal mode — ready for Proton Drive or OneDrive), 1-click portable JSON backups, and automatic silent background update downloads with 1-click install.

</td>
</tr>
</table>

<p align="center"><a href="docs/ADVANCED.md"><b>Explore the architecture, schemas &amp; export pipeline →</b></a></p>

---

## ⚖️ WorkBills vs. Spreadsheets & SaaS

| | Spreadsheets / Invoicing SaaS | <img src="public/logo.png" width="16" height="16" align="top" /> **WorkBills** |
| :--- | :---: | :---: |
| Accounts & subscriptions | ❌ Monthly plans or cloud lock-in | ✅ **100% offline, local & free** |
| Data ownership | ❌ Proprietary databases or brittle sheets | ✅ **Single-file SQLite (`workbills.db`) + 1-click JSON backup** |
| Invoice styling | ❌ Manual formatting every week | ✅ **3 styles, Live Preview, 14 field toggles & custom logo** |
| Task notes & rate math | ❌ Scattered across docs & spreadsheets | ✅ **Rich/Markdown notes, inline math & asset links together** |
| Revenue analytics | ❌ Hand-built formulas & pivot tables | ✅ **Live KPIs, full earnings chart & deliverables mix** |
| App footprint | ❌ Heavy browser tabs or ~100+ MB Electron | ✅ **~5 MB native Tauri v2 desktop app** |

---

## 📦 Install

| Method | How |
| :--- | :--- |
| ⬇️ **Windows Installer *(Recommended)*** | Download `WorkBills_2.4.110_x64-setup.exe` from the [latest release](https://github.com/joyalsiby/WorkBills/releases/latest) (bundles the WebView2 Evergreen Bootstrapper). |
| 🏢 **MSI Package** | Download `WorkBills_2.4.110_x64_en-US.msi` for machine-wide or managed Windows installs. |
| 🎒 **Standalone Portable** | Download `WorkBills_2.4.110_x64-portable.exe` and run it directly — zero installation required. |
| ⚡ **Zero-Install Local Window** | Clone the repo, run `npm install` once, and double-click [`Launch WorkBills.vbs`](Launch%20WorkBills.vbs) for a chromeless desktop window. |

> [!NOTE]
> **Upgrading from older `Weekly Work Billing` builds?** Uninstall the previous `Weekly Work Billing` entry from **Windows Settings → Apps → Installed apps** before installing **WorkBills** to avoid duplicate entries. Your settings and default bills are automatically migrated from `%APPDATA%\weekly-work-billing` to `%APPDATA%\WorkBills`, and any custom synced bill folders (Proton Drive, OneDrive, etc.) are preserved untouched.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action | Shortcut | Action |
| :--- | :--- | :--- | :--- |
| `Ctrl + K` or `/` | Open Command Palette *(Link in Notes)* | `Ctrl + +` / `Ctrl + -` | Zoom In / Out (`75%–150%`) |
| `Ctrl + S` | Save Active Bill *(Editor)* | `Ctrl + 0` | Reset UI Zoom to `100%` |
| `Ctrl + N` | Add New Task *(Editor)* | `Ctrl + Scroll` | Smooth Zoom In / Out |
| `Ctrl + B` | Toggle Sidebar *(Bold in Notes)* | `Ctrl + Shift + D` | Toggle Comfortable / Compact Density |

---

## 🛠️ Built With

[![Tauri v2](https://img.shields.io/badge/Tauri%20v2-24C8DB?style=flat-square&logo=tauri&logoColor=white)](https://v2.tauri.app)
[![Rust](https://img.shields.io/badge/Rust-000000?style=flat-square&logo=rust&logoColor=white)](https://www.rust-lang.org)
[![React 18](https://img.shields.io/badge/React%2018-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Framer Motion](https://img.shields.io/badge/Framer%20Motion-0055FF?style=flat-square&logo=framer&logoColor=white)](https://www.framer.com/motion/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Vibe Coded](https://img.shields.io/badge/Vibe%20Coded-AI--Assisted-10B981?style=flat-square)](docs/README.md)

> **Full transparency:** WorkBills is **vibe coded** — designed, directed, and tested by [Joyal Siby](https://joyalsiby.com) with AI-assisted coding.

Build or run locally with **Node.js 22.5+** *(for built-in `node:sqlite` in local-backend)*, **Rust**, and **Visual Studio C++ Build Tools**:

```powershell
npm install              # Install frontend dependencies
npm run dev              # Local web / Node backend (http://localhost:1425)
npm run tauri dev        # Native Tauri v2 desktop dev mode
npm run tauri build      # Build Windows NSIS & MSI installers
```

See the [Architecture & Advanced Guide](docs/ADVANCED.md) and [Dependencies](docs/DEPENDENCIES.md) for runtime internals, JSON schemas, the brand icon pipeline (`npm run icons`), and release automation.

---

<div align="center">

### 👨‍💻 Made by Joyal Siby

*Product Designer, UI/UX Specialist & Creative Developer*<br />
<sub>“I create experiences — not just pixels.”</sub>

[![Website](https://img.shields.io/badge/joyalsiby.com-10B981?style=for-the-badge&logo=googlechrome&logoColor=white)](https://joyalsiby.com)
[![GitHub](https://img.shields.io/badge/@joyalsiby-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/joyalsiby)

<sub>Vibe coded with care for fast, distraction-free work invoicing · If WorkBills saves you time, consider giving it a ⭐</sub>

</div>

# Changelog

All notable changes to **WorkBills** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

### Versioning Scheme (`MAJOR.MINOR.PPP`)
Starting from `v2.0.110`, WorkBills uses a **3-digit patch number** (baseline `100`, SemVer-compatible across npm, Cargo, Tauri, and Windows MSI) where the increment reflects release importance:
- **`+1` (ones, e.g. `2.0.101`)**: Minor tweak, small fix, or documentation edit
- **`+10` (tens, e.g. `2.0.110`)**: Notable bugfix, UX polish, or focused enhancement
- **`+100` (hundreds, e.g. `2.0.200`)**: Significant multi-fix or maintenance update
- **`+0.1.0` (minor, e.g. `2.1.100`)**: New feature release
- **`+1.0.0` (major, e.g. `3.0.100`)**: Major architecture or breaking release

---

## [2.4.120] - 2026-12-28

### Fixed
- **Stopped Repeated Background Update Check Loop & UI Flicker**:
  - Fixed a React hook dependency loop in `src/store/AppContext.tsx` (`downloadUpdateInternal` → `checkForUpdates` → startup `useEffect`) that caused background update checks to re-trigger every few seconds and flip the Software Updates badge/banner back and forth between `Checking...` and `Up to date`.
  - Reduced automatic background check cadence to **once every 12 hours** (persisted across app restarts via `lastCheckedAt`, with a 6-hour minimum cooldown when coming back online).
  - Kept silent background checks completely invisible in the UI (`updateStatus` only transitions to `Checking...` when manually clicking **Check for Updates**), eliminating banner and badge flicker.

---

## [2.4.110] - 2026-12-28

### Fixed
- **Zero-Rate-Limit Update Checks (Eliminated `GitHub API rate limit reached`)**:
  - Added a static `latest.json` release manifest upload step to `.github/workflows/release.yml` (served from GitHub Releases CDN with zero REST API quota usage).
  - Added native `fetch_latest_release` commands in both Tauri v2 Rust (`src-tauri/src/lib.rs`) and the local Node backend (`local-backend/server.mjs`) that fetch `releases/latest/download/latest.json` first, fall back to `api.github.com` when unthrottled, and finally resolve the `releases/latest` redirect (`/releases/tag/vX.Y.Z`) — guaranteeing update checks never fail with `GitHub API rate limit reached`.
  - Added `ETag` (`If-None-Match`) caching and friendly reset-countdown handling in `src/utils/updater.ts` for standalone browser fallback mode.

---

## [2.4.100] - 2026-12-28

### Added
- **Silent Auto-Update Check & Background Download**:
  - Upgraded the in-app updater (`src/store/AppContext.tsx`, `src/services/backend.ts`, `src-tauri/src/lib.rs`, `local-backend/server.mjs`) with automatic background checks on launch, when coming back online, and every 4 hours (`autoCheckUpdates`), plus silent background downloading of the recommended Windows installer (`autoDownloadUpdates`, enabled by default and persisted in `settings.json`).
  - Added verified cache reuse when an installer with a matching byte size already exists in `Downloads`, a subtle `Update Ready` header pill, and a confirmation toast with a one-click **Install Now** button (with unsaved-changes protection) and clickable file path.
- **Clickable Export Location in Confirmation Banners**:
  - Exporting HTML invoices, PDF invoices, JSON workspace backups, or downloading updates now displays a clickable file location chip inside the floating confirmation banner (`src/App.tsx`, `src/store/AppContext.tsx`) that opens Windows File Explorer directly to the saved file (`reveal_in_folder`), with hover-to-pause auto-dismiss and smart path truncation that keeps the filename legible.
- **Dedicated Library Views (`Clients` & `Task Templates`)**:
  - Promoted **Clients** (`src/components/ClientsView.tsx`) and **Task Templates** (`src/components/TaskTemplatesView.tsx`) out of Settings into first-class **Library** destinations in the grouped main sidebar (**Workspace**, **Library**, **System**) and Command Palette (`Ctrl+K`), complete with live search (`Ctrl+F`), client invoice stats, and full create/edit/duplicate/delete modals.
- **Full-Task Templates (`TaskTemplate`)**:
  - Upgraded `TaskTemplate` (`src/types.ts`) to store the entire deliverable blueprint — `name`, `description` (including Markdown/tables), `costs` (line items, rates, qty, units), and `assets` — while remaining 100% backward-compatible with legacy `{ name, description }` templates in `workbills.db` and JSON backups.
  - Fixed `TaskForm` so **Save as Template** / **Update Template** persists the full task and **Quick load template** populates notes, cost breakdowns, and assets (showing item count and total in the picker).
- **4-Category Settings Hub**:
  - Reorganized `SettingsPanel.tsx` into a calm sticky left sidebar on desktop (and horizontal segmented tabs on narrow screens) across **Business & Billing**, **Branding & Exports**, **Appearance & Shortcuts**, and **Storage & Updates**.

### Changed
- **App-Wide Orven Motion Polish**:
  - Added a unified motion token system (`src/utils/motion.ts`) and `<MotionConfig reducedMotion="user">` (`src/main.tsx`, `src/index.css`) to eliminate abrupt state-switch jumpiness across the entire app: crossfaded view transitions, sliding active pills in the sidebar and `SegmentedTabs`, spring-animated `OrvenSwitch`, animated enter/exit for `OrvenDialog`, `ConfirmModal`, `CommandPalette`, `FloatingPortalPopover`, `OrvenTooltip`, `OrvenContextMenu`, and `TaskForm` dialogs, reusable `<OrvenCollapse>` drawers for conditional panels/banners, rotating task chevrons, and smooth SVG chart bar/donut transitions.

---

## [2.3.120] - 2026-12-27

### Added
- **Resizable Rich Text & Preview Editors**: Enabled vertical drag-resizing (`resize: vertical`) on the Rich Text editor container and Preview pane in `TaskForm.tsx` / `src/index.css` so all three description modes (`Rich Text`, `Markdown`, `Preview`) can be expanded vertically to match long deliverable notes.
- **Rich Text Toolbar Table Button & Visual Table Builder**: Added a dedicated **Insert Table** icon button directly inside the Rich Text snow toolbar (and linked the Markdown **Insert Table** button to the same modal), opening an interactive visual Table Builder dialog (`Add/Remove Columns`, `Add/Remove Rows`, inline Markdown cell support) that inserts clean GFM tables seamlessly.

---

## [2.3.110] - 2026-12-27

### Added
- **Full GitHub-Flavored Markdown (GFM) Table Support in Description & Notes**:
  - Added full GFM pipe-table parsing and round-trip Markdown serialization (`| Col | Col |`, `:---` / `:---:` / `---:` alignments, inline links/formatting inside cells, and escaped pipes) in `src/utils/richMarkdown.ts` and allowlisted `table` / `thead` / `tbody` / `tr` / `th` / `td` (with validated `align`) in `src/utils/sanitize.ts`.
  - Added a live **Preview** tab (`Rich Text | Markdown | Preview`) and a one-click **Insert Table** button in `TaskForm.tsx`, plus automatic table-safe protection so tasks containing tables open directly in Markdown mode (and pasting a Markdown table into Rich Text mode auto-switches to Markdown mode) without Quill stripping `<table>` elements.
  - Added automatic upgrade rendering (`renderRichDescriptionHtml`) so existing bills saved with raw pipe-table paragraphs immediately render as formatted HTML tables in `BillEditor` and all exports.
  - Styled Markdown tables cleanly for both Dark/Light themes in `src/index.css` and isolated nested `.group-desc table` rules from the outer invoice `.items` table across **Modern**, **Minimalist**, and **Corporate** HTML/PDF exports (plus readable row formatting in the `jsPDF` fallback).

---

## [2.3.100] - 2026-12-26

### Added
- **Upgraded Description & Notes Editor (Links + Markdown)**:
  - **Paste URL to Hyperlink**: Pasting any `http://`, `https://`, `mailto:`, or `www.` URL while text is selected immediately turns that selection into a clickable hyperlink (in both Rich Text and Markdown modes).
  - **Right-Click Link & Rich-Text Context Menu**: Right-clicking linked text or selections inside Description & Notes now opens a dedicated Orven context menu with **Edit Link** (`Ctrl+K`), **Open Link**, **Copy Link Address**, **Remove Link**, a **Format** submenu, and Cut/Copy/Paste actions.
  - **Orven Add/Edit Link Dialog**: Clean modal for editing both link display text and URL with protocol validation and one-click unlink.
  - **Markdown Shortcuts & Source Mode**: Added live Markdown typing shortcuts (`#`/`##`/`###` headings, `**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, `-`/`1.` lists, `[ ]`/`[x]` checklists, `> quote`, `` ``` `` code blocks, `[text](url)` links), Markdown paste auto-conversion, a **Rich Text / Markdown** mode toggle, an expanded toolbar (`H1–H3`, strikethrough, inline code, checklists, blockquotes, code blocks), and a collapsible Markdown & Link Shortcuts guide (`src/utils/richMarkdown.ts`, `src/components/TaskForm.tsx`).
- **Accessible Orven Tooltips with Shortcut Badges (`OrvenTooltip`)**: Added a WCAG 1.4.13-compliant portaled tooltip component (`src/components/ui/OrvenUI.tsx`) across buttons, icon actions, KPI headers, and Quill toolbar controls displaying helpful descriptions and `<kbd>` shortcut chips (`Ctrl+B`, `Ctrl+K`, `Ctrl+S`, `Ctrl+N`, `Ctrl+F`, `Ctrl++`, `Ctrl+-`, `Ctrl+0`, `Esc`).

### Changed
- **Standout Attachment Links in All 3 Export Styles & jsPDF**: Redesigned exported deliverable attachment links (`src/utils/exportHtml.ts`) into clearly separated **Attachments** badge rows with paperclip & external-link icons and crisp `12px` semibold typography tailored to **Modern** (emerald pills), **Minimalist** (outlined editorial tags), and **Corporate** (navy left-accent chips), plus added attachment listing to the `jsPDF` fallback and full Markdown styling (`h1–h3`, checklists, blockquotes, code, `hr`) in exported notes.
- **Responsive Layout & UI Stability Across Screen Ratios**: Refined breakpoints and container-query sizing across `App`, `Dashboard`, `BillEditor`, `TaskForm`, `HistoryView`, `SettingsPanel`, `InvoicePreviewModal`, and `NewBillModal` so long amounts, multi-currency pills, Service Period date pickers, donut legends, cost line items, shortcut cards, and report field toggles adapt smoothly without clipping or awkward truncation on narrow, split-screen, or zoomed windows.

### Fixed
- **Context-Aware Keyboard Shortcuts**: Fixed `Ctrl+B` toggling the background sidebar while bolding text in Description & Notes or inside open modals; scoped `Ctrl+K` inside Description & Notes to Add/Edit Link; guarded `Ctrl+S`, `Ctrl+N`, `Ctrl+F`, and `/` so background views never react while dialogs are open; fixed `Esc` stacking for Command Palette and the nested Edit Link dialog; and synced viewport-aware sidebar toggling across Command Palette and right-click menus.

### Removed
- **ClickUp Task Link & Personal Dev Remnants**: Removed the personal `ClickUp task link` input, task card button, export rendering, and `ClickUp Links` export toggle (reducing report visibility toggles from 15 to 14; legacy `clickupLink` fields in older `workbills.db` files and JSON backups are silently ignored for seamless backward compatibility). Replaced personal placeholder examples in Settings → Business Profile and unit tests with generic studio/client placeholders.

---

## [2.2.130] - 2026-12-15

### Fixed
- **Consistent UI Zoom Scaling (`75%–150%`) Across All Views**: Replaced every hardcoded `px` typography, icon, and component sizing rule across the app with `rem`-based units so all elements scale proportionally with UI Zoom (`document.documentElement.style.fontSize`).
  - **Task Descriptions & Rich-Text Editor**: Fixed task description text (`BillEditor.tsx`), task form subpanel headings (`TaskForm.tsx`), and all Quill toolbar/picker/editor/tooltip rules (`src/index.css`) staying frozen in `px` at non-100% zoom levels.
  - **Top Bar & Sidebar**: Fixed `7D / 30D / 90D / All` segmented tabs, `Ctrl+K` shortcut label, bill counter pill, sidebar brand lockup (`WorkBillsLogo` & title/subtitle), navigation items, badges, and recent bill metadata scaling out of sync with neighboring controls (`App.tsx`, `OrvenUI.tsx`).
  - **Shared Orven Components & Modals**: Converted `SectionHeader` (e.g. `Deliverables & Tasks`), `OrvenDialog` titles, `StatusPill` badges, `SegmentedMeter`, `OrvenDonutRing`, `OrvenSelect`, `OrvenDatePicker`, right-click context menus, and secondary labels across `Dashboard`, `HistoryView`, `SettingsPanel`, `CommandPalette`, `NewBillModal`, `ClientModal`, and `InvoicePreviewModal` to `rem`.
  - **Dynamic SVG Chart & Popover Scaling**: Added a `useRootFontScale` observer in `src/components/ui/OrvenUI.tsx` so `OrvenTrajectoryChart` (bars, sticky Y-axis, hover pill, X-axis labels) and `FloatingPortalPopover` (`preferredMaxHeight` for selects and calendars) scale cleanly with UI Zoom without clipping.

---

## [2.2.120] - 2026-12-08

### Changed
- **Professional Invoice Layout (all 3 export styles)**: Rebuilt `generateBillHtml` (`src/utils/exportHtml.ts`) around a standard invoice structure — sender (`From`) details under the logo in the header with a large `Invoice` title and invoice number on the right, followed by a `Bill To` block paired with the invoice details table (dates, service period, billing cycle, PO #). This replaces the side-by-side `From` / `Bill To` boxes that looked unbalanced when client details were sparse.
- **Single Grouped Line-Items Table**: Tasks now render as groups inside one items table (task name, description and links as a group heading, indented cost lines, and a subtotal only when a task has multiple lines) instead of a separate bordered card, table and `Task Total` divider per task.
- **Modern Style Redesign**: Removed the stacked cards, boxed metadata, dashed dividers and extra borders in favor of a clean emerald accent bar, soft table header, hairline group separators and a tinted `Amount Due` panel.
- **Corporate Style Redesign**: Replaced the Times New Roman boxed layout with a professional navy-and-slate design — spaced uppercase `INVOICE` title, navy rule, labeled details grid, navy table header, shaded task groups and a solid navy `Amount Due` bar.
- **Minimalist Refresh**: Kept the existing editorial look while adopting the new header, `Bill To` placement and grouped items table.
- **Print & PDF Polish**: A4 `@page` sizing, no double margins in PDF output, repeating table headers across pages, redundant auto-generated titles hidden (custom titles show as a `Subject` line), duplicate `Attn:` hidden when it matches the client name, and the `jsPDF` fallback now mirrors the new layout.

### Fixed
- **Empty `Bill To` After Updating Client Details**: Invoices keep a frozen client snapshot, so details added to a saved client in Settings never reached existing invoices. The editor now detects outdated snapshots and shows a **Client details changed · Update** action, and Live Preview offers **Use latest client details**. The editor client strip also shows phone and address.

---

## [2.2.110] - 2026-12-08

### Security
- **Strict Rich-Text HTML & URL Sanitization (`src/utils/sanitize.ts`)**: Added an allowlist DOM sanitizer for task descriptions (`BillEditor` and `exportHtml`) and `http:` / `https:` / `mailto:` protocol enforcement for external ClickUp/asset links (`backendService.openExternalUrl` and exported HTML).
- **Tauri CSP & Sandboxed Preview Iframe**: Enabled a strict Content Security Policy in `src-tauri/tauri.conf.json` (replacing `csp: null`) and locked `InvoicePreviewModal`’s `<iframe>` to `sandbox=""`.
- **Backend & Local RPC Hardening**: Added `Origin` and `Content-Type: application/json` CSRF guards to `/__workbills/rpc` (`vite.config.ts`), restricted `write_text_file` in `src-tauri/src/lib.rs` to `.html` / `.htm` files, and replaced `cmd /c start` installer launching with direct `.exe` / `msiexec.exe /i` execution in both Rust and Node backends.
- **Dependency Patching**: Applied safe `npm audit fix` updates (patching `lodash`, `source-map-js`, and transitive packages).

### Fixed
- **`NewBillModal` Client Edit Reset & Nested Escape**: Prevented creating/editing a client inside `NewBillModal` from wiping custom dates, cycle, or PO #, and guarded nested `Esc` handling so pressing Escape in `ClientModal` only closes the child dialog.
- **Merge-Safe JSON Backup Import**: Updated `import_backup_json` in both `src-tauri/src/db.rs` and `local-backend/db.mjs` to upsert clients instead of wiping existing clients when importing partial backups.
- **Custom Service Period Preservation**: Changing `Invoice Date` in `BillEditor` now preserves manually edited Service Periods instead of silently overwriting them.
- **Mixed-Currency Totals & `jsPDF` Pagination**: Surfaced clear per-currency breakdowns in `Dashboard` and `HistoryView` when bills span multiple currencies, added page-break checks before Payment Instructions & Notes in `exportBillToJsPdf`, refreshed `dbSizeBytes` when opening Settings, and raised floating Toasts to `z-[10010]` so they appear above open modals.

### Added
- **Automated SQLite Unit Tests & CI Quality Gates**: Added Node (`tests/db.test.mjs`, `npm test`) and Rust (`src-tauri/src/db.rs` `#[cfg(test)]`) SQLite migration & backup merge tests, upgraded `.github/workflows/release.yml` to Node 22 LTS, and enabled `npm test`, `cargo clippy -- -D warnings`, and `cargo test` in CI.

---

## [2.2.100] - 2026-12-07

### Added
- **Cloud-Sync-Safe SQLite Workspace Database (`workbills.db`)**: Migrated bills, clients, business profile, billing schedules, invoice numbering counters, invoice defaults, export preferences, and task templates into a single self-contained SQLite file (`workbills.db` using `PRAGMA journal_mode = DELETE` and `synchronous = FULL` for Proton Drive / OneDrive safety) across both Tauri v2 Rust (`src-tauri/src/db.rs`, bundled `rusqlite`) and the local Node backend (`local-backend/db.mjs`, built-in `node:sqlite`), while keeping machine-local UI preferences in `%APPDATA%\WorkBills\settings.json`.
- **Zero-Risk Automatic Legacy JSON Migration & Portable Backups**: Automatically imports existing `bill-*.json` files and legacy business fields from `settings.json` into `workbills.db` on first load, safely archives migrated JSON files into `legacy-json-backup/`, and adds **Export JSON Backup** / **Import JSON** buttons in Settings.
- **Flexible Multi-Cycle Billing Schedules & New Invoice Modal**: Added `Weekly`, `Monthly` (with automatic shorter-month clamping), `Daily`, and `Custom` cycles with **Rolling (Same-Day)** and **Next-Day Billing** (e.g., Sunday-billed Sun–Sat periods) in Settings and a pre-filled `NewBillModal` (`src/components/NewBillModal.tsx`, `src/utils/billingDates.ts`).
- **Client Preferences & Directory**: Added a full Client directory in Settings and inline client pick/create/edit in both `NewBillModal` and `BillEditor` (`src/components/ClientModal.tsx`), Default Client selection, optional per-client currency/cycle/payment-terms defaults, and frozen `Bill To` client snapshots on every invoice.
- **Professional Invoicing Standards**: Added Your Business Profile (`From`) in Settings, Due Date & Payment Terms (`Due on Receipt`, `Net 7/14/15/30/45/60`, custom), Invoice Status tracking (`Draft`, `Sent`, `Paid`, `Void`, auto-derived `Overdue`) with Paid/Pending Dashboard KPIs and History status filters, optional Discount (`%` / fixed) & customizable Tax, Payment Instructions & Footer Notes, PO / Reference #, optional Cost Item unit labels (`hrs`, `days`, `qty`, `items`, `fixed`, `pages`), and an in-app **Live Invoice Preview** dialog (`src/components/InvoicePreviewModal.tsx`).
- **Token-Based Invoice Numbering & Linked Titles**: Added configurable invoice number patterns (`{PREFIX}`, `{YYYY}`, `{YY}`, `{MM}`, `{CLIENT}`, `{SEQ:N}`), Yearly/Monthly/Never reset policies, high-water sequence counters so deleted/archived bills never reuse numbers, inline editable `Invoice #` with duplicate-number warnings, auto-synced linked titles (`titleCustomized` + one-click Sync Title), and smart export filenames (`INV-2026-0041_ClientName.pdf`).
- **Granular Report Field Visibility**: Added 15 individual visibility switches in Settings and inside Live Preview to pick exactly which sections and metadata fields appear in exported HTML & PDF reports.

### Changed
- **Multi-Line Standard Report Metadata & Export Polish**: Replaced the single-line report metadata strip in `src/utils/exportHtml.ts` (and `jsPDF` fallback) with a clean right-aligned multi-line table using standard labels (`Invoice #`, `Invoice Date`, `Due Date`, `Service Period`, `Billing Cycle`, `PO / Ref #`), side-by-side `From` / `Bill To` blocks, consistent `tabular-nums` currency formatting, structured totals summary, and print pagination guards.
- **Responsive Layout & Typography Overhaul**: Added a slide-over sidebar drawer below `768px`, automatic icon-rail collapse at `768px–1079px`, lowered native window `minWidth` to `420px`, fixed editor card overflow on narrow/split-screen windows, redesigned the sidebar **Recent Bills** list into a clean 2-line layout with status dots, and unified typography by removing monospace fonts, all-caps micro-headers, and unnecessary Unicode symbols.

---

## [2.1.100] - 2026-12-07

### Added
- **In-App Software Updates Tracker & Downloader**: Added a **Software Updates** card in Settings (`src/components/SettingsPanel.tsx`) powered by GitHub Releases (`src/utils/updater.ts`) with SemVer version comparison, silent background checks on startup (`autoCheckUpdates` toggle in `settings.json`), subtle sidebar `Update` / `Ready` badges, and a Command Palette (`Ctrl+K`) **Check for Updates** action.
- **Native Windows Update Downloads & Installer Launch**: Added `download_update_asset`, `launch_downloaded_update`, and `reveal_in_folder` commands in both Tauri v2 Rust (`src-tauri/src/lib.rs`) and the local Node backend (`local-backend/server.mjs`) with live `SegmentedMeter` download progress, package format selection (NSIS `.exe`, `.msi`, Portable `.exe`), atomic `.part` downloads into `Downloads`, and unsaved-changes protection before running the installer.
- **Dynamic Build Version Injection**: Injected `__APP_VERSION__` from `package.json` in `vite.config.ts` so Settings and the updater always stay in sync with the packaged version.

### Changed
- **Orven Obsidian Social Preview & README Banner**: Redesigned `docs/assets/social-preview.svg` / `.png` to authentically mirror WorkBills' Orven Obsidian dashboard UI and set it as the full-width `README.md` header banner.
- **Project Structure Organization**: Moved `convertIcon.js` → `scripts/build-icons.mjs`, `release-notes.md` → `docs/RELEASE_NOTES.md`, `docs/social-preview.*` → `docs/assets/`, and consolidated `src/lib/utils.ts` → `src/utils/cn.ts`.

---

## [2.0.200] - 2026-12-07

### Added
- **Automatic `%APPDATA%` Data Migration**: Both the Tauri v2 Rust backend (`src-tauri/src/lib.rs`) and local Node backend (`local-backend/server.mjs`) now store app data in `%APPDATA%\WorkBills` and automatically copy `settings.json` and default `bills/` from legacy `%APPDATA%\weekly-work-billing` on first launch.
- **Pure-Vector GitHub Social Preview Pipeline**: Added borderless `1280×640` vector artwork (`docs/social-preview.svg`), standalone official GitHub Octocat mark (`docs/assets/github-mark-white.svg`), and `npm run social-preview` (`scripts/build-social-preview.mjs`) to render `docs/social-preview.png` via `sharp`.

### Changed
- **Full Rebrand to `WorkBills`**: Renamed repository, package (`workbills`), Rust crate & binary (`workbills.exe`), Tauri product name (`WorkBills`), bundle identifier (`com.joyal.workbills`), Windows installer artifacts (`WorkBills_<ver>_x64-*`), UI window/sidebar/about labels, and GitHub Actions release pipeline to support upcoming non-weekly billing workflows.

---

## [2.0.110] - 2026-12-07

### Fixed
- **Single-Instance Window Focus (`tauri-plugin-single-instance`)**: Clicking the desktop or Start Menu shortcut while WorkBills is already running now restores (if minimized, preserving maximized state) and focuses the existing main window instead of opening a duplicate window.

### Changed
- **3-Digit Patch Versioning Policy**: Adopted the `MAJOR.MINOR.PPP` versioning convention (starting at `2.0.110`) with importance-based increments (`+1`, `+10`, `+100`, minor, major).
- **README & Visual Showcase**: Redesigned `README.md` with a centered Fluent hero header, 3-step workflow overview, 2×3 highlights grid, comparison table, compact keyboard shortcuts, and a curated Dark/Light screenshots gallery (`docs/screenshots/`).
- **Documentation**: Updated `docs/ADVANCED.md` and `docs/DEPENDENCIES.md` with single-instance architecture details, `tauri-plugin-single-instance`, and the new release versioning rules.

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

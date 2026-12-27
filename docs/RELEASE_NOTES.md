# WorkBills v2.4.100 — Silent Auto-Updates, Full-Task Templates, Categorized Settings & Smooth Motion

A major workflow and UX polish release introducing silent background updates, clickable export locations, full-blueprint Task Templates, dedicated Library views, a 4-category Settings hub, and smooth app-wide animations.

---

## ✨ What's New

### 🔄 Silent Auto-Update Check & Background Download
- WorkBills now checks GitHub Releases automatically on launch, when coming back online, and every 4 hours, and **silently downloads** the recommended Windows installer in the background (`Download Updates Silently in Background` toggle in **Settings → Storage & Updates**).
- Reuses already-downloaded size-matched installers instantly, displays a non-intrusive **Update Ready** pill in the top bar, and shows a confirmation banner with one-click **Install Now** (respecting unsaved bill changes) and a clickable file location.

### 📂 Clickable Export Location in Confirmation Banners
- After exporting an HTML invoice, PDF invoice, or JSON workspace backup, the existing confirmation banner now displays a **clickable file path chip** that opens Windows File Explorer directly to the exported file (`explorer /select`).
- Hovering over the banner automatically pauses dismissal so you never miss the click.

### 📚 Full-Task Templates & Dedicated Library (`Clients` + `Task Templates`)
- **Full-Task Templates**: Saving and loading templates now copies the **entire deliverable** — task name, rich/Markdown notes (including tables), full **Cost Breakdown** (line items, rates, qty, units), and **Deliverable Assets** — while staying 100% backward-compatible with older templates.
- **Library Sidebar Section**: Promoted **Clients** and **Task Templates** into dedicated top-level views under **Library** (and searchable via `Ctrl+K`) with search (`Ctrl+F`), client invoice volume stats, and full create/edit/duplicate/delete workflows.

### 🧭 4-Category Settings Hub
- Reorganized Settings from a single long scroll into four focused categories — **Business & Billing**, **Branding & Exports**, **Appearance & Shortcuts**, and **Storage & Updates** — with a sticky category sidebar on desktop and responsive horizontal tabs on smaller windows.

### ✨ Smooth App-Wide Orven Motion
- Unified spring and ease-out transitions across view switches, sliding sidebar & segmented tab pills, modals, Command Palette, dropdowns, calendar views, tooltips, context menus, collapsible drawers, task rows, and Dashboard charts — respecting OS `prefers-reduced-motion`.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.4.100_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.4.100_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.4.100_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](https://github.com/joyalsiby/WorkBills/blob/main/CHANGELOG.md) and [Architecture & Advanced Guide](./ADVANCED.md).

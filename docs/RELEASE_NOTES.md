# WorkBills v2.3.110 — Full Markdown Table Support

A focused release adding full GitHub-Flavored Markdown (GFM) table support to **Description & Notes**, **Bill Editor**, **Live Preview**, and all three **HTML / PDF** export themes.

---

## ✨ What's New

### 📊 Markdown Tables in Notes & Exports
- **Full GFM Table Parsing & Alignment**: Supports standard Markdown pipe tables (`| Title | Link |`, `| :--- | :---: | ---: |`) with inline links, bold/italic/code formatting inside cells, and round-trip Markdown serialization.
- **Table-Safe Editing & Live Preview**: Added a **Preview** tab (`Rich Text | Markdown | Preview`) and one-click **Insert Table** button in the Task Editor. Tasks with tables automatically open in **Markdown** mode (and pasting a Markdown table into Rich Text auto-switches to Markdown mode) so table markup is never stripped.
- **Automatic Upgrade for Saved Tasks**: Previously saved tasks containing raw pipe-table paragraphs immediately render as clean, styled tables in the Bill Editor and exported invoices without needing manual reformatting.
- **Styled Across All 3 Export Themes**: Dedicated table styling for **Modern**, **Minimalist**, and **Corporate** exports (fully isolated from the outer invoice line-items table) plus clean row output in the `jsPDF` fallback.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.3.110_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.3.110_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.3.110_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](https://github.com/joyalsiby/WorkBills/blob/main/CHANGELOG.md) and [Architecture & Advanced Guide](./ADVANCED.md).

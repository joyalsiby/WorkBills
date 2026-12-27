# WorkBills v2.3.120 — Resizable Rich Text Editor & Visual Table Builder

A focused polish release making **Description & Notes** equally capable in both Rich Text and Markdown modes.

---

## ✨ What's New

### ↔️ Vertically Resizable Rich Text & Preview Panes
- Added the same bottom-right vertical drag-resize handle from Markdown mode to both the **Rich Text** editor and **Preview** pane (`src/index.css`, `TaskForm.tsx`), so you can drag to expand notes comfortably without clipping toolbar dropdowns.

### 📊 Table Button in Rich Text Toolbar + Visual Table Builder
- Added an **Insert Table** button right inside the **Rich Text** formatting toolbar (with Orven tooltip) alongside Markdown mode's **Insert Table** action.
- Clicking it opens a visual **Insert Table** dialog where you can add/remove columns and rows, type headers and cells (including inline Markdown links like `[Link](https://...)`), and insert a clean table into your task notes.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.3.120_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.3.120_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.3.120_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](https://github.com/joyalsiby/WorkBills/blob/main/CHANGELOG.md) and [Architecture & Advanced Guide](./ADVANCED.md).

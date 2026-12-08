# WorkBills v2.2.120 — Professional Invoice Export Redesign

A focused export update that makes every invoice style look clean and client-ready, and fixes `Bill To` details not appearing on existing invoices.

---

## ✨ What's New

### 🧾 Standard, Professional Invoice Layout
- **Sender in the header, Bill To beside the details**: Your `From` details now sit under your logo, with a large `Invoice` title and number on the right. `Bill To` is paired with the invoice details (dates, service period, billing cycle, PO #), so sparse client info no longer leaves an empty box.
- **One grouped items table**: Tasks render as groups inside a single table (name, description, links, indented cost lines, subtotal only when needed) instead of separate boxed cards with repeated dividers.
- **Cleaner totals, payment details & notes**, repeating table headers across PDF pages, A4 sizing without double margins, and custom bill titles shown as a `Subject` line.

### 🎨 Export Styles
- **Modern**: Rebuilt without stacked cards, boxes and dashed lines — emerald accent bar, soft table header, hairline separators and a tinted `Amount Due` panel.
- **Corporate**: Replaced the boxed Times New Roman look with a professional navy design — spaced `INVOICE` title, details grid, navy table header and a solid `Amount Due` bar.
- **Minimalist**: Same editorial style, now with the new layout.

### 🐛 Fixes
- **Bill To stays empty after editing a client**: Invoices store a snapshot of the client. When the saved client in Settings has newer details, the editor now shows **Client details changed · Update**, and Live Preview offers **Use latest client details**.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.2.120_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.2.120_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.2.120_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](../CHANGELOG.md) and [docs/ADVANCED.md](ADVANCED.md).

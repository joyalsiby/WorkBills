# WorkBills v2.3.100 — Rich Markdown Notes, Smart Shortcuts, Tooltips & Export Polish

A feature-packed usability and polish release bringing a much stronger Description & Notes editor, standout invoice attachment links, context-aware keyboard shortcuts, accessible tooltips with shortcut hints, responsive layout hardening, and cleanup of early personal development remnants.

---

## ✨ What's New

### 📝 Description & Notes: Smart Hyperlinks & Markdown
- **Paste URL to Hyperlink**: Select any text in Description & Notes and press `Ctrl+V` with a URL (`https://`, `http://`, `mailto:`, or `www.`) to turn the selection straight into a clickable hyperlink.
- **Right-Click Link Editing**: Right-click any link or text selection in Description & Notes to **Edit Link** (`Ctrl+K`), **Open Link**, **Copy Link Address**, **Remove Link**, or apply inline formatting.
- **Live Markdown & Source Toggle**: Type Markdown naturally (`# / ## / ###`, `**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, `- [ ]` checklists, `> quote`, `` ``` `` code blocks, `[label](url)`), paste Markdown cleanly, or switch between **Rich Text** and **Markdown** modes at any time.

### 📎 Standout Exported Attachment Links (All 3 Themes)
- Redesigned Deliverable Asset links across **Modern**, **Minimalist**, and **Corporate** HTML/PDF exports (plus the `jsPDF` fallback) into a clearly separated **Attachments** section with crisp badge styling and icons so links stand out instead of blending into task descriptions.

### 💬 Accessible Tooltips & Shortcut Hints
- Added hover & keyboard-focus tooltips across the workspace, toolbar, editor, settings, and dialogs — showing helpful descriptions alongside `<kbd>` shortcut chips (`Ctrl+K`, `Ctrl+B`, `Ctrl+S`, `Ctrl+N`, `Ctrl+F`, `Ctrl++ / - / 0`, `Esc`).

---

## 🐛 Fixes & Cleanup

- **Shortcut Scoping Fixes**: Pressing `Ctrl+B` in Description & Notes now bolds text cleanly without toggling the sidebar behind the modal; `Ctrl+K` edits links inside notes; and background shortcuts (`Ctrl+S`, `Ctrl+N`, `Ctrl+F`, `/`) stay quiet whenever a modal dialog is open.
- **Responsive Stability Across Screen Sizes & Ratios**: Hardened layouts across Dashboard, Bill Editor (including Service Period pickers and summary controls), Task Form cost items, Billing History, Settings, and Live Preview so labels, amounts, and pills stay readable at narrow, split-screen, and high-zoom window sizes.
- **Removed ClickUp & Early Dev Remnants**: Removed the personal `ClickUp task link` field and export toggle (now 14 report field toggles; existing older databases/backups load silently without issue) and replaced personal placeholder examples in Business Profile settings.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.3.100_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.3.100_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.3.100_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](https://github.com/joyalsiby/WorkBills/blob/main/CHANGELOG.md) and [Architecture & Advanced Guide](./ADVANCED.md).

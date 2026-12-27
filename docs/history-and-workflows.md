<div class="gh-nav">

[← Live Preview, Branding & Exports](./exporting-and-branding.md) · [Home](./README.md) · [Next: Storage, Backups & Updates →](./storage-backups-and-updates.md)

</div>

# Billing History, Search & Shortcuts

WorkBills is built for speed: search every invoice or task note in milliseconds, act on rows with right-click context menus, or navigate the entire workspace without leaving the keyboard.

---

## Billing History & Filtering

Open **Billing History** from the sidebar to inspect your entire invoice archive.

![Billing History View with Status Filters](./images/billing-history.png)

- **Full-Text Search (`Ctrl+F`)** — Instantly filters bills by title, client name, invoice number, billing cycle, PO / Reference #, task name, and task description text.
- **Status Filter Tabs** — Filter by `All`, `Draft`, `Sent`, `Paid`, `Overdue`, or `Void`. The header badge updates live with the matching bill count and total (with per-currency breakdowns when filtered bills span multiple currencies).
- **Sort Order** — Toggle between **Newest First** and **Oldest First**.
- **Row Quick Actions** — Every row offers one-click **Duplicate**, **Export HTML**, **Export PDF**, **Open**, and **Delete**.
- **Safe Undoable Deletion** — Deleting a bill asks for confirmation and immediately displays a toast banner with a one-click **Undo** button to restore the bill cleanly if deleted by mistake.

---

## Command Palette (`Ctrl+K` or `/`)

Press `Ctrl+K` (or `/` whenever you are not typing in an input) to launch the glassmorphic **Command Palette**.

![Command Palette Overlay](./images/command-palette.png)

From the Command Palette you can:
- **Jump directly to any bill or task** — Search across invoice numbers, clients, PO numbers, and individual task names/notes.
- **Navigate views** — Dashboard, Billing History, Clients, Task Templates, and Settings (grouped cleanly in the main sidebar under **Workspace**, **Library**, and **System**).
- **Run workspace actions** — Create New Bill, Save active bill, Toggle Sidebar, Toggle Density, Switch Theme, Zoom In/Out/Reset, Check for Updates (jumps directly to **Settings → Storage & Updates**), or Reload Bills from Storage Folder.

Use `↑` / `↓` to highlight, `Enter` to run, and `Esc` to close.

---

## Native Right-Click Context Menus

WorkBills replaces the default webview menu with context-aware desktop menus:

- **Right-click any bill row** (in Billing History or Sidebar Recent Bills) — Open in Editor, Duplicate Bill, Export HTML, Export PDF, or Delete Bill.
- **Right-click inside Description & Notes** — Edit Link (`Ctrl+K`), Open Link, Copy Link Address, Remove Link, Format submenu (`Bold`, `Italic`, `Underline`, `Strikethrough`, `Inline Code`), plus Cut, Copy, Paste (auto-hyperlinks URLs onto selected text), and Select All.
- **Right-click inside text inputs** — Cut, Copy, Paste, and Select All.
- **Right-click selected text** — Copy Selected Text.
- **Right-click workspace canvas** — New Bill, Command Palette, **View** submenu (Sidebar, Density, Theme, Zoom In/Out/Reset), and Reload Bills from Disk.

---

## Appearance, Density, Responsive Layout & UI Zoom

Tailor WorkBills to any display or split-screen workflow:

- **Themes** — **Orven Obsidian (Dark)**, **Alabaster (Light)**, or **System Default** (configurable under **Settings → Appearance & Shortcuts**).
- **Row Density (`Ctrl+Shift+D`)** — Switch between **Comfortable (Spacious)** and **Compact (High-Density)** across all cards, tables, modals, and inputs.
- **UI Zoom (`75%–150%`)** — Scales every font, icon, editor toolbar, chart, and floating popover smoothly in 5% increments using `rem` scaling (`Ctrl++`, `Ctrl+-`, `Ctrl+0`, `Ctrl+Scroll`, or the Settings selector).
- **Smooth Orven Motion** — Unified spring and ease-out transitions keep view switches, sliding sidebar & tab pills, modals, Command Palette, dropdowns, calendar modes, collapsible panels, and chart updates fluid while respecting OS `prefers-reduced-motion`.
- **Hover & Focus Tooltips** — Buttons, icon actions, KPI headers, and editor toolbar controls show accessible Orven tooltips with descriptions and keyboard shortcut badges (`Ctrl+K`, `Ctrl+B`, `Ctrl+S`, `Ctrl+N`, `Esc`, etc.).
- **Responsive Layout & 4-Category Settings Hub** — WorkBills scales down to `420px` wide for side-by-side multitasking with container-aware legends and adaptive grids: at `768px–1079px` the sidebar switches automatically to a compact icon rail, below `768px` it becomes a slide-over drawer, and Settings automatically adapts from a sticky left category sidebar into compact horizontal tabs.

---

## Complete Keyboard Shortcuts Reference

Workspace shortcuts are context-aware — formatting keys inside **Description & Notes** (`Ctrl+B`, `Ctrl+I`, `Ctrl+U`, `Ctrl+K`) never trigger background workspace actions while editing or when a modal dialog is open.

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `Ctrl + K` or `/` | Global | Open Command Palette |
| `Ctrl + B` | Global *(outside inputs/modals)* | Collapse / Expand Sidebar (or Drawer on narrow windows) |
| `Ctrl + Shift + D` | Global | Toggle Comfortable / Compact Density |
| `Ctrl + +` / `Ctrl + -` | Global | Zoom In / Zoom Out (`75%–150%`) |
| `Ctrl + 0` | Global | Reset UI Zoom to `100%` |
| `Ctrl + Scroll` | Global | Smooth Zoom In / Out |
| `Ctrl + S` | Bill Editor | Save Active Bill |
| `Ctrl + N` | Bill Editor | Add New Task |
| `Ctrl + F` | Editor / History | Focus Task Filter or Billing History Search |
| `Ctrl + B / I / U` | Description & Notes | Bold, Italic, or Underline selected text |
| `Ctrl + K` | Description & Notes | Insert or Edit Link |
| `Esc` | Modals / Palette | Close the active topmost dialog cleanly |

<div class="gh-nav">

---

[← Live Preview, Branding & Exports](./exporting-and-branding.md) · [Home](./README.md) · [Next: Storage, Backups & Updates →](./storage-backups-and-updates.md)

</div>

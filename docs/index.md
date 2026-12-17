---
layout: home

hero:
  name: WorkBills
  text: Work billing & invoicing. Zero clutter.
  tagline: Offline-first Windows desktop app for logging deliverables, managing clients, calculating itemized rates, and exporting client-ready HTML & PDF invoices.
  image:
    src: /logo.svg
    alt: WorkBills Logo
  actions:
    - theme: brand
      text: Get Started
      link: /getting-started
    - theme: alt
      text: Read the Handbook
      link: /README
    - theme: alt
      text: Download for Windows
      link: https://github.com/joyalsiby/WorkBills/releases/latest

features:
  - icon: 🧾
    title: Clients, Cycles & Inline Math
    details: Save clients with Bill To snapshots, schedule Weekly, Monthly, Daily, or Custom cycles, and evaluate live rate formulas like 95 * 1.25 directly inside cost fields.
    link: /creating-and-editing-bills
  - icon: 📊
    title: Live Revenue & Mix Analytics
    details: Track 28-day revenue, Paid/Pending/Overdue totals, a horizontally scrollable Earnings Trajectory chart, and a case-insensitive Deliverables Mix donut ring.
    link: /dashboard-and-analytics
  - icon: 📄
    title: Live Preview & HTML/PDF Export
    details: Switch between Modern, Minimalist, and Corporate styles, toggle 15 report fields live in-app, embed your custom logo, and export self-contained HTML or crisp vector PDF.
    link: /exporting-and-branding
  - icon: ⚡
    title: Single-File SQLite & Cloud Sync
    details: Everything lives in one cloud-sync-safe workbills.db file (DELETE journal mode) ready for Proton Drive or OneDrive, plus 1-click portable JSON backups.
    link: /storage-backups-and-updates
  - icon: ⌨️
    title: Keyboard-First Orven UI
    details: Glassmorphic Command Palette (Ctrl+K), native right-click context menus, Obsidian Dark & Alabaster Light themes, density toggle, and smooth 75%–150% UI Zoom.
    link: /history-and-workflows
  - icon: 🔄
    title: Lightweight Native Runtime
    details: Built on Tauri v2 (~5 MB Windows installer), single-instance window focus, automatic legacy JSON migration, and built-in GitHub Releases updates.
    link: /getting-started
---

<div class="wb-showcase vp-doc">

## See WorkBills in Action

WorkBills keeps your entire invoicing workflow fast, local, and clutter-free — from live analytics to itemized tasks and client-ready PDF exports.

![WorkBills Dashboard — Orven Obsidian](./images/dashboard-dark.png)

<div class="wb-showcase-grid">
  <div class="wb-showcase-card">
    <img src="./images/bill-editor.png" alt="Bill and Deliverables Editor" />
    <h3>Bill &amp; Deliverables Editor</h3>
    <p>Linked titles, duplicate invoice # guards, client snapshot sync, drag-to-reorder tasks, and live tax/discount totals.</p>
  </div>
  <div class="wb-showcase-card">
    <img src="./images/invoice-preview.png" alt="Live Invoice Preview" />
    <h3>Live Preview &amp; 15 Field Toggles</h3>
    <p>Inspect Modern, Minimalist, or Corporate layouts live and toggle any section before exporting HTML or vector PDF.</p>
  </div>
</div>

## End-to-End Workflow

![WorkBills End-to-End Billing Workflow](./images/diagram-invoice-workflow.svg)

</div>

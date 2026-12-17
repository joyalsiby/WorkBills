# WorkBills v2.2.130 — Consistent UI Zoom Scaling

A focused UI polish release ensuring every component, text block, chart, and editor control scales cleanly and proportionally across the full `75%–150%` UI Zoom range.

---

## 🐛 Fixes & Polish

### 🔍 Full-App UI Scaling Consistency
- **Task Descriptions & Editor**: Fixed rich-text task descriptions, `Deliverables & Tasks` section headers, status pills, task form subpanels, and the Quill rich-text editor (toolbar, header picker, editor area, and link tooltip) staying stuck at fixed `px` sizes when zooming in or out.
- **Top Bar & Sidebar Alignment**: Converted the `7D / 30D / 90D / All` time range control, `Ctrl+K` badge, bill counter pill, `WorkBillsLogo`, sidebar brand lockup, nav links, and recent bills metadata to `rem` units so top-bar controls stay evenly aligned at every zoom level.
- **Shared Components, Charts & Popovers**: Converted all remaining fixed-pixel labels and widths across `OrvenUI` (`SectionHeader`, `OrvenDialog`, `StatusPill`, `SegmentedMeter`, `OrvenDonutRing`, context menus) and all modals/views to `rem`, and made the **Earnings Trajectory** SVG chart and floating select/date-picker popovers adapt dynamically to the active zoom scale without clipping.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.2.130_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.2.130_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.2.130_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](https://github.com/joyalsiby/WorkBills/blob/main/CHANGELOG.md) and [Architecture & Advanced Guide](./ADVANCED.md).

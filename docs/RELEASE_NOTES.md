# WorkBills v2.4.120 — Calm 12-Hour Update Cadence & Flicker Fix

A focused bugfix release stopping repeated background update checks and eliminating `Checking...` / `Up to date` badge and banner flicker in Settings.

---

## 🛠️ What's Fixed

### 🔕 Fixed Repeated Background Update Loop & UI Flicker
- **Eliminated Re-Trigger Loop**: Fixed a React effect dependency cycle in `AppContext.tsx` that caused automatic update checks to repeatedly re-run after each check completed.
- **Calm 12-Hour Cadence**: Reduced automatic update checks to **at most once every 12 hours** (remembered across app restarts via `lastCheckedAt`, with a 6-hour cooldown when reconnecting online).
- **Zero Badge / Banner Flicker**: Silent background checks no longer toggle `Up to date` to `Checking...` or collapse/re-expand the status banner — `Checking...` only appears when you manually click **Check for Updates**.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.4.120_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.4.120_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.4.120_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](https://github.com/joyalsiby/WorkBills/blob/main/CHANGELOG.md) and [Architecture & Advanced Guide](./ADVANCED.md).

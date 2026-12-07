# WorkBills v2.0.200 — WorkBills Rebrand & Seamless Data Migration

The repository, desktop executable, Windows installers, and app metadata are now unified under **WorkBills** (`workbills.exe`, `com.joyal.workbills`) to prepare for upcoming non-weekly billing workflows — with zero-touch data migration from earlier `Weekly Work Billing` installs.

---

## ✨ What's New

### 🏷️ Unified `WorkBills` Brand & Packaging
- **Clean Product Identity**: Updated app name, window title, binary (`workbills.exe`), bundle identifier (`com.joyal.workbills`), and Windows installer packages (`WorkBills_2.0.200_x64-*`).
- **GitHub Repository & Social Preview**: Updated all repo links/badges to [`joyalsiby/WorkBills`](https://github.com/joyalsiby/WorkBills) and added a borderless pure-vector `1280×640` social preview generator (`npm run social-preview`).

### 🔄 Seamless Data Continuity
- **Automatic `%APPDATA%` Migration**: On first launch, WorkBills automatically copies `settings.json` and default `bills/` from `%APPDATA%\weekly-work-billing` into `%APPDATA%\WorkBills`. Custom synced bill folders (Proton Drive, OneDrive, etc.) continue working without any changes.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.0.200_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.0.200_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.0.200_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

## 🔄 Upgrading from `Weekly Work Billing`

1. Uninstall the older **`Weekly Work Billing`** entry from **Windows Settings → Apps → Installed apps** before running the **WorkBills** installer so you don't have duplicate Start Menu entries.
2. Your settings and bill folders migrate automatically on first launch.

Full details in [CHANGELOG.md](CHANGELOG.md) and [docs/ADVANCED.md](docs/ADVANCED.md).

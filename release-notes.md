# WorkBills v2.0.110 — Single-Instance Window Switching & Visual Showcase

A focused quality-of-life update for **WorkBills v2** ensuring shortcut launches always switch back to your running window, paired with a refreshed documentation showcase and our new 3-digit patch versioning scheme.

---

## ✨ What's New

### 🪟 Single-Instance Window Focus
- **No More Duplicate Windows**: Added `tauri-plugin-single-instance` (`v2.5.5`) to the native Tauri v2 backend.
- **Smart Window Restore**: Clicking the desktop or Start Menu shortcut while WorkBills is open now unminimizes (only when minimized, preserving maximized state), shows, and brings the existing window cleanly to the foreground.

### 📖 Documentation & Versioning
- **Redesigned README & Screenshots Gallery**: Added Dark & Light dashboard, Bill Editor, Task Editor, Billing History, Command Palette, and Settings screenshots.
- **3-Digit Patch Versioning (`MAJOR.MINOR.PPP`)**: Adopted importance-based increments (`+1`, `+10`, `+100`, minor, major) documented in `CHANGELOG.md` and `docs/ADVANCED.md`.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`Weekly Work Billing_2.0.110_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`Weekly Work Billing_2.0.110_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`Weekly Work Billing_2.0.110_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](CHANGELOG.md) and [docs/ADVANCED.md](docs/ADVANCED.md).

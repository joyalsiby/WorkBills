# WorkBills v2.2.110 — Security Hardening, Bug Fixes & Automated SQLite Tests

A focused hardening and polish update for WorkBills `v2.2.x` addressing security, data-import safety, modal usability, mixed-currency clarity, and automated CI testing.

---

## ✨ What's New

### 🛡️ Security Hardening
- **Allowlist HTML & URL Sanitization**: Task descriptions and external ClickUp/asset links are now strictly sanitized across the editor, live preview, and exported HTML reports (blocking unsafe tags, inline scripts, and non-`http`/`https`/`mailto` schemes).
- **Strict Tauri CSP & Sandboxed Preview**: Enabled a production Content Security Policy in WebView2 and locked the Live Invoice Preview `<iframe>` to `sandbox=""`.
- **Hardened Local RPC & Installer Launch**: Added Origin/Content-Type CSRF checks to the local Vite RPC server, restricted `write_text_file` to `.html`/`.htm` exports, and switched Windows installer launches from `cmd /c start` to direct `.exe` / `msiexec.exe /i` spawning.

### 🐛 Reliability & UI Fixes
- **New Invoice Modal Polish**: Creating or editing a client inside **New Invoice** no longer resets your selected dates, cycle, or PO #, and pressing `Esc` inside the client dialog only closes that dialog.
- **Merge-Safe JSON Backup Imports**: Importing a partial JSON backup now merges clients safely instead of overwriting unrelated saved clients.
- **Custom Service Periods & Mixed Currencies**: Manually customized Service Periods are preserved when editing `Invoice Date`; Dashboard and History display transparent per-currency breakdowns when bills use multiple currencies.
- **Toast Layering, Live DB Size & PDF Pagination**: Floating toasts now render cleanly above open dialogs, Settings refreshes the live `workbills.db` size automatically, and the `jsPDF` fallback adds page-break guards before Payment Instructions & Notes.

### 🧪 Automated Testing & CI
- Added Node (`npm test`) and Rust (`cargo test`) SQLite migration & backup unit tests, resolved all `cargo clippy -- -D warnings` lints, and upgraded GitHub Actions release CI to Node 22 LTS.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.2.110_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.2.110_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.2.110_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](../CHANGELOG.md) and [docs/ADVANCED.md](ADVANCED.md).

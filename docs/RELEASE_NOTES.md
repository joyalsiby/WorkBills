# WorkBills v2.4.110 — Zero-Rate-Limit Auto-Updater

A focused reliability update that eliminates `GitHub API rate limit reached` errors when checking for updates.

---

## 🛠️ What's Fixed

### 🚫 Zero-Rate-Limit Update Checks
- **Static `latest.json` Release Manifest**: Every GitHub Release now publishes a lightweight `latest.json` manifest served via GitHub's release CDN (`releases/latest/download/latest.json`) — completely bypassing GitHub's 60 req/hr unauthenticated API limit.
- **Native 3-Stage Lookup (`src-tauri/src/lib.rs`, `local-backend/server.mjs`)**: Checks `latest.json` first, falls back to the GitHub API when unthrottled, and falls back to resolving the `/releases/latest` redirect tag so update checks succeed even on shared IPs or VPNs where `api.github.com` is throttled.
- **ETag Conditional Caching**: Browser fallback mode now caches `ETag` (`If-None-Match`) responses so `304 Not Modified` checks consume zero API quota.

---

## 📦 Downloads

| File | Description |
| :--- | :--- |
| **`WorkBills_2.4.110_x64-setup.exe`** | Recommended Windows NSIS installer (per-user, embedded WebView2 Bootstrapper) |
| **`WorkBills_2.4.110_x64_en-US.msi`** | Windows MSI package for machine-wide or managed installations |
| **`WorkBills_2.4.110_x64-portable.exe`** | Standalone portable executable (zero installation required) |

---

Full details in [CHANGELOG.md](https://github.com/joyalsiby/WorkBills/blob/main/CHANGELOG.md) and [Architecture & Advanced Guide](./ADVANCED.md).

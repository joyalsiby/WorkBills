# Dependencies

Complete breakdown of runtime packages, development tooling, Rust crates, system requirements, and CI actions used by **WorkBills v2.2.130**.

---

## 1. Frontend Runtime Dependencies (`package.json`)

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `react` / `react-dom` | `^18.2.0` | Core UI rendering and component lifecycle |
| `@tauri-apps/api` | `^2.1.1` | Tauri v2 IPC (`invoke`) and native window events |
| `@tauri-apps/plugin-dialog` | `^2.0.3` | Native Windows open/folder/save dialogs |
| `@tauri-apps/plugin-fs` | `^2.0.3` | Native filesystem integration |
| `@tauri-apps/plugin-opener` | `^2.0.1` | Opening external ClickUp & asset URLs in the default browser |
| `framer-motion` | `^12.35.1` | Drag-to-reorder task list (`Reorder`) and fluid micro-transitions |
| `lucide-react` | `^0.577.0` | Crisp stroke icon library across navigation, toolbar, and modals |
| `react-quill` | `^2.0.0` | Rich-text task description editor (headings, lists, links, formatting) |
| `jspdf` | `^2.5.2` | Pure-JS fallback PDF invoice generator |
| `jspdf-autotable` | `^3.8.4` | Structured itemized cost breakdown tables in `jsPDF` fallback |
| `clsx` | `^2.1.1` | Conditional CSS class composition |
| `tailwind-merge` | `^3.5.0` | Conflict-free Tailwind utility class merging |

---

## 2. Development & Build Tooling (`package.json`)

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `@tauri-apps/cli` | `^2.1.0` | Tauri v2 dev runner and Windows NSIS/MSI bundler |
| `vite` | `^5.1.6` | Fast HMR dev server, local backend middleware, and production bundler |
| `@vitejs/plugin-react` | `^4.2.1` | React Fast Refresh & JSX transform for Vite |
| `typescript` | `^5.2.2` | Strict static type checking (`tsc`) |
| `tailwindcss` | `^3.4.19` | Utility-first styling powering Orven Obsidian & Alabaster tokens |
| `postcss` / `autoprefixer` | `^8.5.8` / `^10.4.27` | CSS processing and vendor prefixing |
| `sharp` | `^0.34.5` | High-DPI SVG-to-PNG/ICO icon & social preview generator (`scripts/build-icons.mjs`, `scripts/build-social-preview.mjs`) |
| `vitepress` | `^1.6.4` | Static documentation site generator powering GitHub Pages from `docs/` (`npm run docs:build`) |
| `eslint` | `^8.57.0` | Code quality linting (`--max-warnings 0`) |
| `@typescript-eslint/eslint-plugin` & `parser` | `^7.1.1` | TypeScript ESLint rules and parser |
| `eslint-plugin-react-hooks` | `^4.6.0` | React Hooks dependency & rules-of-hooks verification |
| `eslint-plugin-react-refresh` | `^0.4.5` | Fast Refresh component export validation |
| `@types/node`, `@types/react`, `@types/react-dom` | `^22.10.0`, `^18.2.64`, `^18.2.21` | TypeScript ambient type definitions |

---

## 3. Native Rust / Tauri v2 Crates (`src-tauri/Cargo.toml`)

| Crate | Version | Purpose |
| :--- | :--- | :--- |
| `tauri` | `2` | Native WebView2 windowing, IPC command router, and app lifecycle |
| `tauri-build` | `2` *(build)* | Compile-time manifest, capability, and Windows resource generation |
| `tauri-plugin-dialog` | `2` | Native Windows file & folder picker backend |
| `tauri-plugin-fs` | `2` | Scoped filesystem access plugin |
| `tauri-plugin-opener` | `2` | Native URL/file launcher |
| `tauri-plugin-single-instance` | `2` | Prevents duplicate app windows by focusing the already-open instance on relaunch |
| `serde` (`derive`) | `1` | Serialization/deserialization support |
| `serde_json` | `1` | JSON parsing and pretty-printing for `settings.json`, `workbills.db` backups, and legacy `bill-*.json` migration |
| `dirs` | `5.0` | Resolves `%APPDATA%` (`config_dir`) for seamless v1.x storage continuity |
| `base64` | `0.22` | Base64 encoding of custom invoice logos into inline `data:` URIs |
| `rusqlite` (`bundled`) | `0.32` | Embedded SQLite engine powering single-file `workbills.db` workspace storage (zero external DLLs) |

---

## 4. System & Runtime Prerequisites

### End Users (Windows 10 / 11)
- **Microsoft Edge WebView2 Runtime** — Preinstalled on Windows 11; automatically installed on Windows 10 via the embedded Evergreen Bootstrapper in the `.exe` / `.msi` installer.
- **Microsoft Edge or Google Chrome** *(optional)* — Used headlessly for crisp vector PDF invoice export (falls back cleanly to `jsPDF` if absent).

### Developers Building from Source
- **Node.js** `22.5+` (or `20.x+` for frontend builds; `22.5+` provides built-in `node:sqlite` for `local-backend`) + `npm`
- **Rust toolchain** (`stable` via `rustup` / `winget install Rustlang.Rustup`)
- **Visual Studio C++ Build Tools** (MSVC linker `link.exe` + Windows SDK) for compiling native Tauri v2 binaries

---

## 5. GitHub Actions CI/CD Dependencies (`.github/workflows/`)

| Action | Version | Role |
| :--- | :--- | :--- |
| `actions/checkout` | `@v4` | Checks out the repository source for release, Pages, and Wiki sync workflows |
| `actions/setup-node` | `@v4` | Provisions Node.js 22 LTS with npm cache |
| `dtolnay/rust-toolchain` | `@stable` | Installs stable Rust toolchain on `windows-latest` (`release.yml`) |
| `swatinem/rust-cache` | `@v2` | Caches compiled Rust crates under `src-tauri/target` (`release.yml`) |
| `tauri-apps/tauri-action` | `@v0` | Builds Tauri v2 bundles (`.msi`, NSIS `.exe`) and publishes the GitHub Release (`release.yml`) |
| `actions/configure-pages` | `@v5` | Configures GitHub Pages deployment environment (`docs-pages.yml`) |
| `actions/upload-pages-artifact` | `@v3` | Uploads the built VitePress site artifact (`docs/.vitepress/dist`) (`docs-pages.yml`) |
| `actions/deploy-pages` | `@v4` | Deploys the documentation site to GitHub Pages (`docs-pages.yml`) |
| GitHub CLI (`gh`) | preinstalled | Attaches the standalone portable `.exe` to the published release (`release.yml`) |

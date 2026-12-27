import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import {
  dbFilePath,
  deleteBillById,
  ensureMigrated,
  exportBackupJson,
  importBackupJson,
  loadWorkspaceBundle,
  openDb,
  readAllBills,
  upsertBillConn,
  writeWorkspacePrefsConn,
} from "./db.mjs";

const APP_PREF_KEYS = [
  "storagePath",
  "logoPath",
  "theme",
  "density",
  "uiScale",
  "autoCheckUpdates",
  "autoDownloadUpdates",
];

function readRawSettingsJson() {
  const settingsPath = path.join(getAppDataDir(), "settings.json");
  if (!fs.existsSync(settingsPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(settingsPath, "utf8"));
  } catch {
    return null;
  }
}

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const LATEST_MANIFEST_URL =
  "https://github.com/joyalsiby/WorkBills/releases/latest/download/latest.json";
const LATEST_RELEASE_API_URL =
  "https://api.github.com/repos/joyalsiby/WorkBills/releases/latest";
const LATEST_RELEASE_PAGE_URL =
  "https://github.com/joyalsiby/WorkBills/releases/latest";

function buildRedirectReleasePayload(tag) {
  const ver = String(tag || "")
    .trim()
    .replace(/^v/i, "");
  const tagName = `v${ver}`;
  const baseDl = `https://github.com/joyalsiby/WorkBills/releases/download/${tagName}`;
  const setupName = `WorkBills_${ver}_x64-setup.exe`;
  const msiName = `WorkBills_${ver}_x64_en-US.msi`;
  const portableName = `WorkBills_${ver}_x64-portable.exe`;

  return {
    tag_name: tagName,
    name: `WorkBills v${ver}`,
    html_url: `https://github.com/joyalsiby/WorkBills/releases/tag/${tagName}`,
    published_at: "",
    body: "",
    assets: [
      {
        name: setupName,
        browser_download_url: `${baseDl}/${setupName}`,
        size: 0,
      },
      {
        name: msiName,
        browser_download_url: `${baseDl}/${msiName}`,
        size: 0,
      },
      {
        name: portableName,
        browser_download_url: `${baseDl}/${portableName}`,
        size: 0,
      },
    ],
  };
}

let currentDownloadProgress = { downloaded: 0, total: 0, percent: 0 };

function getDownloadsDir() {
  const dir = path.join(os.homedir(), "Downloads");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function isAllowedUpdateUrl(url) {
  const str = String(url || "");
  return (
    str.startsWith("https://github.com/joyalsiby/WorkBills/releases/download/") ||
    str.startsWith("https://objects.githubusercontent.com/")
  );
}

function sanitizeAssetFilename(fileName) {
  const trimmed = String(fileName || "").trim();
  if (
    !trimmed ||
    trimmed.includes("..") ||
    trimmed.includes("/") ||
    trimmed.includes("\\")
  ) {
    throw new Error("Invalid update filename");
  }
  return path.basename(trimmed);
}

function migrateLegacyAppData(legacyDir, newDir) {
  if (!fs.existsSync(legacyDir)) return;

  const legacySettings = path.join(legacyDir, "settings.json");
  const newSettings = path.join(newDir, "settings.json");
  if (fs.existsSync(legacySettings) && !fs.existsSync(newSettings)) {
    try {
      fs.copyFileSync(legacySettings, newSettings);
    } catch {
      // ignore migration errors
    }
  }

  const legacyBills = path.join(legacyDir, "bills");
  const newBills = path.join(newDir, "bills");
  if (fs.existsSync(legacyBills)) {
    const newHasBills =
      fs.existsSync(newBills) && fs.readdirSync(newBills).length > 0;
    if (!newHasBills) {
      fs.mkdirSync(newBills, { recursive: true });
      for (const file of fs.readdirSync(legacyBills)) {
        const src = path.join(legacyBills, file);
        const dst = path.join(newBills, file);
        try {
          if (fs.statSync(src).isFile() && !fs.existsSync(dst)) {
            fs.copyFileSync(src, dst);
          }
        } catch {
          // ignore
        }
      }
    }
  }
}

function getAppDataDir() {
  const base =
    process.env.APPDATA ||
    (process.platform === "darwin"
      ? path.join(os.homedir(), "Library", "Application Support")
      : path.join(os.homedir(), ".config"));
  const dir = path.join(base, "WorkBills");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  // Seamlessly carry over settings and default bills from legacy weekly-work-billing folder
  migrateLegacyAppData(path.join(base, "weekly-work-billing"), dir);
  return dir;
}

function getDefaultBillsDir() {
  const dir = path.join(getAppDataDir(), "bills");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function resolveStorageDir(storagePath) {
  const trimmed = String(storagePath || "").trim();
  return trimmed ? trimmed : getDefaultBillsDir();
}

function findHeadlessBrowser() {
  if (process.platform === "win32") {
    const candidates = [
      process.env.LOCALAPPDATA
        ? path.join(
            process.env.LOCALAPPDATA,
            "Google",
            "Chrome",
            "Application",
            "chrome.exe"
          )
        : "",
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
      "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    ].filter(Boolean);
    return candidates.find((p) => fs.existsSync(p)) || null;
  }
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

async function runWindowsDialog({ mode, initialDir = "", defaultFileName = "", title = "" }) {
  if (process.platform !== "win32") return null;
  const psScript = path.join(__dirname, "pick-dialog.ps1");
  const args = [
    "-NoProfile",
    "-STA",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    psScript,
    "-Mode",
    mode,
  ];
  if (initialDir) args.push("-InitialDir", initialDir);
  if (defaultFileName) args.push("-DefaultFileName", defaultFileName);
  if (title) args.push("-Title", title);

  try {
    const { stdout } = await execFileAsync("powershell.exe", args, {
      timeout: 180000,
      windowsHide: true,
      encoding: "utf8",
    });
    const picked = String(stdout || "").trim();
    return picked || null;
  } catch (err) {
    console.error("[WorkBills Dialog Error]:", err?.stderr || err?.message || err);
    return null;
  }
}

export async function executeCommand(cmd, args = {}) {
  switch (cmd) {
    case "get_default_storage_path":
      return getDefaultBillsDir();

    case "get_settings": {
      return readRawSettingsJson();
    }

    case "save_settings": {
      const settingsPath = path.join(getAppDataDir(), "settings.json");
      const raw = args.settings || {};
      const appPrefs = {};
      for (const key of APP_PREF_KEYS) {
        if (Object.prototype.hasOwnProperty.call(raw, key) && raw[key] !== undefined) {
          appPrefs[key] = raw[key];
        }
      }
      fs.writeFileSync(settingsPath, JSON.stringify(appPrefs, null, 2), "utf8");
      return true;
    }

    case "get_workspace_data": {
      const dir = resolveStorageDir(args.storagePath);
      const legacySettings = readRawSettingsJson();
      return loadWorkspaceBundle(dir, legacySettings);
    }

    case "save_workspace_prefs": {
      const dir = resolveStorageDir(args.storagePath);
      const db = openDb(dir);
      try {
        writeWorkspacePrefsConn(db, args.workspace || {});
      } finally {
        db.close();
      }
      return true;
    }

    case "export_workspace_backup": {
      const dir = resolveStorageDir(args.storagePath);
      const savePath = await runWindowsDialog({
        mode: "save-json",
        defaultFileName:
          args.defaultFileName ||
          `workbills-backup-${new Date().toISOString().split("T")[0]}.json`,
        title: "Export WorkBills JSON Backup",
      });
      if (!savePath) return { canceled: true };
      const db = openDb(dir);
      try {
        ensureMigrated(db, dir, readRawSettingsJson());
      } finally {
        db.close();
      }
      const jsonContent = exportBackupJson(dir);
      fs.writeFileSync(savePath, jsonContent, "utf8");
      return { canceled: false, path: savePath };
    }

    case "import_workspace_backup": {
      const dir = resolveStorageDir(args.storagePath);
      const openPath = await runWindowsDialog({
        mode: "open-json",
        title: "Import WorkBills JSON Backup",
      });
      if (!openPath) return { canceled: true };
      const rawJson = fs.readFileSync(openPath, "utf8");
      const res = importBackupJson(dir, rawJson);
      return { canceled: false, path: openPath, ...res };
    }

    case "get_history": {
      const dir = resolveStorageDir(args.storagePath);
      const db = openDb(dir);
      try {
        ensureMigrated(db, dir, readRawSettingsJson());
        return readAllBills(db);
      } finally {
        db.close();
      }
    }

    case "save_bill": {
      const dir = resolveStorageDir(args.storagePath);
      const bill = args.bill;
      if (!bill || !bill.id) throw new Error("Bill missing id");
      const db = openDb(dir);
      try {
        upsertBillConn(db, bill, false);
      } finally {
        db.close();
      }
      return dbFilePath(dir);
    }

    case "delete_bill": {
      const dir = resolveStorageDir(args.storagePath);
      return deleteBillById(dir, args.billId);
    }

    case "read_logo_data_uri": {
      const logoPath = String(args.logoPath || "").trim();
      if (!logoPath || !fs.existsSync(logoPath)) return null;
      const ext = path.extname(logoPath).toLowerCase().replace(".", "");
      const mimeMap = {
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        svg: "image/svg+xml",
        webp: "image/webp",
        ico: "image/x-icon",
        bmp: "image/bmp",
      };
      const mime = mimeMap[ext] || "image/png";
      const data = fs.readFileSync(logoPath);
      return `data:${mime};base64,${data.toString("base64")}`;
    }

    case "select_folder":
      return runWindowsDialog({
        mode: "folder",
        initialDir: args.initialDir || "",
        title: "Select WorkBills Storage Folder",
      });

    case "select_logo":
      return runWindowsDialog({
        mode: "logo",
        initialDir: args.initialDir || "",
        title: "Select Logo Image",
      });

    case "export_html": {
      const savePath = await runWindowsDialog({
        mode: "save-html",
        defaultFileName: args.defaultFileName || "bill.html",
        title: "Export Bill as HTML",
      });
      if (!savePath) return { canceled: true };
      fs.writeFileSync(savePath, String(args.html || ""), "utf8");
      return { canceled: false, path: savePath };
    }

    case "export_pdf": {
      const savePath = await runWindowsDialog({
        mode: "save-pdf",
        defaultFileName: args.defaultFileName || "bill.pdf",
        title: "Export Bill as PDF",
      });
      if (!savePath) return { canceled: true, ok: false };

      const browser = findHeadlessBrowser();
      if (!browser) {
        return { canceled: false, ok: false, path: savePath, fallback: true };
      }

      const tmpHtml = path.join(
        os.tmpdir(),
        `workbills-export-${Date.now()}.html`
      );
      fs.writeFileSync(tmpHtml, String(args.html || ""), "utf8");
      const htmlUrl = `file:///${tmpHtml.replace(/\\/g, "/")}`;

      try {
        await execFileAsync(
          browser,
          [
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            `--print-to-pdf=${savePath}`,
            htmlUrl,
          ],
          { timeout: 30000, windowsHide: true }
        );
        const ok = fs.existsSync(savePath);
        return { canceled: false, ok, path: savePath };
      } catch {
        return { canceled: false, ok: false, path: savePath, fallback: true };
      } finally {
        try {
          if (fs.existsSync(tmpHtml)) fs.unlinkSync(tmpHtml);
        } catch {
          // ignore
        }
      }
    }

    case "fetch_latest_release": {
      const fetchWithTimeout = async (url, init = {}, timeoutMs = 10000) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          return await fetch(url, {
            ...init,
            redirect: "follow",
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timer);
        }
      };

      // 1. Primary (Zero API rate limit): static latest.json on GitHub Releases CDN
      try {
        const res = await fetchWithTimeout(LATEST_MANIFEST_URL, {
          headers: { "User-Agent": "WorkBills-Updater" },
        });
        if (res.ok) {
          const json = await res.json();
          if (json && typeof json.tag_name === "string" && json.tag_name.trim()) {
            return json;
          }
        }
      } catch {
        // fall through
      }

      // 2. Fallback: GitHub REST API (when unthrottled)
      try {
        const res = await fetchWithTimeout(LATEST_RELEASE_API_URL, {
          headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "WorkBills-Updater",
          },
        });
        if (res.ok) {
          const json = await res.json();
          if (json && typeof json.tag_name === "string" && json.tag_name.trim()) {
            return json;
          }
        }
      } catch {
        // fall through
      }

      // 3. Zero-API-rate-limit fallback: resolve /releases/latest -> /releases/tag/vX.Y.Z
      try {
        const res = await fetchWithTimeout(LATEST_RELEASE_PAGE_URL, {
          method: "HEAD",
          headers: { "User-Agent": "WorkBills-Updater" },
        });
        const finalUrl = String(res.url || "");
        const idx = finalUrl.lastIndexOf("/releases/tag/");
        if (idx >= 0) {
          const tag = finalUrl
            .slice(idx + "/releases/tag/".length)
            .split(/[?#/]/)[0]
            .trim();
          if (tag) {
            return buildRedirectReleasePayload(tag);
          }
        }
      } catch {
        // fall through
      }

      throw new Error("Unable to check for updates. Check your internet connection.");
    }

    case "get_download_progress":
      return currentDownloadProgress;

    case "download_update_asset": {
      const url = String(args.url || "");
      if (!isAllowedUpdateUrl(url)) {
        throw new Error("Refused to download from untrusted update URL");
      }
      const safeName = sanitizeAssetFilename(args.fileName);
      const expectedTotal = Number(args.totalSize) || 0;
      const dir = getDownloadsDir();
      const finalPath = path.join(dir, safeName);
      const partPath = path.join(dir, `${safeName}.part`);

      // Reuse already-downloaded installer when file size matches GitHub release metadata
      if (expectedTotal > 0 && fs.existsSync(finalPath)) {
        try {
          if (fs.statSync(finalPath).size === expectedTotal) {
            currentDownloadProgress = {
              downloaded: expectedTotal,
              total: expectedTotal,
              percent: 100,
            };
            return finalPath;
          }
        } catch {
          // fall through to fresh download
        }
      }

      currentDownloadProgress = {
        downloaded: 0,
        total: expectedTotal,
        percent: 0,
      };

      const res = await fetch(url, { redirect: "follow" });
      if (!res.ok || !res.body) {
        throw new Error(`Download failed with HTTP ${res.status}`);
      }

      const headerTotal = Number(res.headers.get("content-length")) || 0;
      const total = headerTotal || expectedTotal;
      const fileStream = fs.createWriteStream(partPath);
      const reader = res.body.getReader();
      let downloaded = 0;

      try {
        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            fileStream.write(Buffer.from(value));
            downloaded += value.byteLength;
            const percent =
              total > 0 ? Math.min(99, Math.floor((downloaded * 100) / total)) : 0;
            currentDownloadProgress = { downloaded, total, percent };
          }
        }
        await new Promise((resolve, reject) => {
          fileStream.end(() => resolve(undefined));
          fileStream.on("error", reject);
        });
      } catch (err) {
        fileStream.destroy();
        if (fs.existsSync(partPath)) fs.unlinkSync(partPath);
        throw err;
      }

      if (fs.existsSync(finalPath)) {
        fs.unlinkSync(finalPath);
      }
      fs.renameSync(partPath, finalPath);
      currentDownloadProgress = {
        downloaded,
        total: total || downloaded,
        percent: 100,
      };
      return finalPath;
    }

    case "launch_downloaded_update": {
      const target = path.resolve(String(args.filePath || "").trim());
      const downloadsDir = path.resolve(getDownloadsDir());
      const ext = path.extname(target).toLowerCase();
      if (!fs.existsSync(target) || (ext !== ".exe" && ext !== ".msi")) {
        throw new Error("Downloaded installer not found");
      }
      if (!target.toLowerCase().startsWith(downloadsDir.toLowerCase())) {
        throw new Error("Installer must reside in the Downloads folder");
      }
      // Launch directly without cmd.exe shell parsing
      const child =
        ext === ".msi"
          ? spawn("msiexec.exe", ["/i", target], {
              detached: true,
              stdio: "ignore",
              windowsHide: false,
            })
          : spawn(target, [], {
              detached: true,
              stdio: "ignore",
              windowsHide: false,
            });
      child.unref();
      return true;
    }

    case "reveal_in_folder": {
      const target = path.resolve(String(args.filePath || "").trim());
      if (!fs.existsSync(target)) {
        throw new Error("File not found");
      }
      const child = spawn("explorer.exe", [`/select,${target}`], {
        detached: true,
        stdio: "ignore",
      });
      child.unref();
      return true;
    }

    default:
      throw new Error(`Unknown command: ${cmd}`);
  }
}

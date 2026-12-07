import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
      const settingsPath = path.join(getAppDataDir(), "settings.json");
      if (!fs.existsSync(settingsPath)) return null;
      return JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    }

    case "save_settings": {
      const settingsPath = path.join(getAppDataDir(), "settings.json");
      fs.writeFileSync(
        settingsPath,
        JSON.stringify(args.settings || {}, null, 2),
        "utf8"
      );
      return true;
    }

    case "get_history": {
      const dir = resolveStorageDir(args.storagePath);
      if (!fs.existsSync(dir)) return [];
      const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
      const billsMap = new Map();
      for (const file of files) {
        try {
          const content = JSON.parse(
            fs.readFileSync(path.join(dir, file), "utf8")
          );
          if (content && content.id) {
            billsMap.set(content.id, content);
          }
        } catch {
          // ignore malformed json
        }
      }
      return Array.from(billsMap.values()).sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    }

    case "save_bill": {
      const dir = resolveStorageDir(args.storagePath);
      const bill = args.bill;
      if (!bill || !bill.id) throw new Error("Bill missing id");
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
      for (const file of files) {
        const filePath = path.join(dir, file);
        try {
          const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
          if (content.id === bill.id) {
            fs.unlinkSync(filePath);
          }
        } catch {
          // ignore
        }
      }

      const dateStr = new Date(bill.date).toISOString().split("T")[0];
      const safeTitle = String(bill.title || "untitled")
        .replace(/[^a-z0-9]/gi, "_")
        .toLowerCase();
      const fileName = `bill-${dateStr}-${safeTitle}.json`;
      const filePath = path.join(dir, fileName);
      fs.writeFileSync(filePath, JSON.stringify(bill, null, 2), "utf8");
      return filePath;
    }

    case "delete_bill": {
      const dir = resolveStorageDir(args.storagePath);
      const billId = args.billId;
      if (!fs.existsSync(dir)) return false;
      const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
      let deleted = false;
      for (const file of files) {
        const filePath = path.join(dir, file);
        try {
          const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
          if (content.id === billId) {
            fs.unlinkSync(filePath);
            deleted = true;
          }
        } catch {
          // ignore
        }
      }
      return deleted;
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
      const child = spawn("cmd", ["/c", "start", "", target], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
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

import {
  Bill,
  DensityMode,
  Settings,
  ThemeMode,
  UpdateDownloadProgress,
} from "../types";
import { exportBillToJsPdf, generateBillHtml } from "../utils/exportHtml";

const UI_PREFS_KEY = "workbills_ui_prefs_v2";
const FALLBACK_SETTINGS_KEY = "workbills_fallback_settings_v2";
const FALLBACK_BILLS_KEY = "workbills_fallback_bills_v2";

export interface UiPrefs {
  theme: ThemeMode;
  density: DensityMode;
  uiScale: number;
  sidebarCollapsed: boolean;
}

export function loadUiPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme:
          parsed.theme === "light" || parsed.theme === "system"
            ? parsed.theme
            : "dark",
        density: parsed.density === "compact" ? "compact" : "comfortable",
        uiScale: Number(parsed.uiScale) || 105,
        sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    theme: "dark",
    density: "comfortable",
    uiScale: 105,
    sidebarCollapsed: false,
  };
}

export function saveUiPrefs(prefs: Partial<UiPrefs>): UiPrefs {
  const next: UiPrefs = { ...loadUiPrefs(), ...prefs };
  try {
    localStorage.setItem(UI_PREFS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

async function tauriInvoke<T>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

async function viteRpc<T>(
  cmd: string,
  args?: Record<string, unknown>,
  timeoutMs = 15000
): Promise<{ ok: true; data: T } | { ok: false }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("/__workbills/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cmd, args: args || {} }),
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false };
    const json = await res.json();
    if (json && json.ok) {
      return { ok: true, data: json.data as T };
    }
  } catch {
    // fall through
  } finally {
    clearTimeout(timer);
  }
  return { ok: false };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function loadFallbackBills(): Bill[] {
  try {
    const raw = localStorage.getItem(FALLBACK_BILLS_KEY);
    return raw ? (JSON.parse(raw) as Bill[]) : [];
  } catch {
    return [];
  }
}

function saveFallbackBills(bills: Bill[]) {
  try {
    localStorage.setItem(FALLBACK_BILLS_KEY, JSON.stringify(bills));
  } catch {
    // ignore
  }
}

export const backendService = {
  async getDefaultStoragePath(): Promise<string> {
    if (isTauriRuntime()) {
      return tauriInvoke<string>("get_default_storage_path");
    }
    const res = await viteRpc<string>("get_default_storage_path");
    return res.ok ? res.data : "Browser Local Storage";
  },

  async getSettings(): Promise<Partial<Settings> | null> {
    if (isTauriRuntime()) {
      return tauriInvoke<Partial<Settings> | null>("get_settings");
    }
    const res = await viteRpc<Partial<Settings> | null>("get_settings");
    if (res.ok) return res.data;

    try {
      const raw = localStorage.getItem(FALLBACK_SETTINGS_KEY);
      return raw ? (JSON.parse(raw) as Partial<Settings>) : null;
    } catch {
      return null;
    }
  },

  async saveSettings(settings: Settings): Promise<void> {
    if (isTauriRuntime()) {
      await tauriInvoke("save_settings", { settings });
      return;
    }
    const res = await viteRpc("save_settings", { settings });
    if (!res.ok) {
      try {
        localStorage.setItem(FALLBACK_SETTINGS_KEY, JSON.stringify(settings));
      } catch {
        // ignore
      }
    }
  },

  async getHistory(storagePath: string): Promise<Bill[]> {
    if (isTauriRuntime()) {
      return tauriInvoke<Bill[]>("get_history", { storagePath });
    }
    const res = await viteRpc<Bill[]>("get_history", { storagePath });
    if (res.ok && Array.isArray(res.data)) {
      return res.data;
    }
    return loadFallbackBills().sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  },

  async saveBill(storagePath: string, bill: Bill): Promise<void> {
    if (isTauriRuntime()) {
      await tauriInvoke("save_bill", { storagePath, bill });
      return;
    }
    const res = await viteRpc("save_bill", { storagePath, bill });
    if (!res.ok) {
      const bills = loadFallbackBills().filter((b) => b.id !== bill.id);
      bills.unshift(bill);
      saveFallbackBills(bills);
    }
  },

  async deleteBill(storagePath: string, billId: string): Promise<boolean> {
    if (isTauriRuntime()) {
      return tauriInvoke<boolean>("delete_bill", { storagePath, billId });
    }
    const res = await viteRpc<boolean>("delete_bill", { storagePath, billId });
    if (res.ok) return Boolean(res.data);

    const existing = loadFallbackBills();
    const next = existing.filter((b) => b.id !== billId);
    saveFallbackBills(next);
    return next.length !== existing.length;
  },

  async readLogoDataUri(logoPath?: string): Promise<string | null> {
    if (!logoPath) return null;
    if (logoPath.startsWith("data:")) return logoPath;
    if (isTauriRuntime()) {
      return tauriInvoke<string | null>("read_logo_data_uri", { logoPath });
    }
    const res = await viteRpc<string | null>("read_logo_data_uri", { logoPath });
    return res.ok ? res.data : null;
  },

  async selectFolder(initialDir?: string): Promise<string | null> {
    if (isTauriRuntime()) {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const picked = await open({
        directory: true,
        multiple: false,
        defaultPath: initialDir || undefined,
        title: "Select WorkBills Storage Folder",
      });
      return typeof picked === "string" && picked.trim() ? picked.trim() : null;
    }
    const res = await viteRpc<string | null>(
      "select_folder",
      { initialDir },
      120000
    );
    return res.ok && res.data ? res.data : null;
  },

  async selectLogo(initialDir?: string): Promise<string | null> {
    if (isTauriRuntime()) {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const picked = await open({
        directory: false,
        multiple: false,
        defaultPath: initialDir || undefined,
        title: "Select Logo Image",
        filters: [
          {
            name: "Images",
            extensions: ["png", "jpg", "jpeg", "svg", "webp", "ico", "bmp"],
          },
        ],
      });
      return typeof picked === "string" && picked.trim() ? picked.trim() : null;
    }
    const res = await viteRpc<string | null>(
      "select_logo",
      { initialDir },
      120000
    );
    return res.ok && res.data ? res.data : null;
  },

  async exportHtml(
    bill: Bill,
    settings: Settings
  ): Promise<{ canceled: boolean; path?: string }> {
    const logoDataUri = await this.readLogoDataUri(settings.logoPath);
    const html = generateBillHtml(bill, settings, logoDataUri);
    const defaultFileName = `bill-${bill.date.split("T")[0]}.html`;

    if (isTauriRuntime()) {
      const { save } = await import("@tauri-apps/plugin-dialog");
      const savePath = await save({
        title: "Export Bill as HTML",
        defaultPath: defaultFileName,
        filters: [{ name: "HTML", extensions: ["html"] }],
      });
      if (!savePath) return { canceled: true };
      await tauriInvoke("write_text_file", {
        filePath: savePath,
        content: html,
      });
      return { canceled: false, path: savePath };
    }

    const res = await viteRpc<{ canceled: boolean; path?: string }>(
      "export_html",
      { html, defaultFileName },
      120000
    );
    if (res.ok) return res.data;

    downloadBlob(
      new Blob([html], { type: "text/html;charset=utf-8;" }),
      defaultFileName
    );
    return { canceled: false, path: defaultFileName };
  },

  async exportPdf(
    bill: Bill,
    settings: Settings
  ): Promise<{ canceled: boolean; path?: string }> {
    const logoDataUri = await this.readLogoDataUri(settings.logoPath);
    const html = generateBillHtml(bill, settings, logoDataUri);
    const defaultFileName = `bill-${bill.date.split("T")[0]}.pdf`;

    if (isTauriRuntime()) {
      const { save } = await import("@tauri-apps/plugin-dialog");
      const savePath = await save({
        title: "Export Bill as PDF",
        defaultPath: defaultFileName,
        filters: [{ name: "PDF", extensions: ["pdf"] }],
      });
      if (!savePath) return { canceled: true };

      const ok = await tauriInvoke<boolean>("export_html_to_pdf", {
        html,
        outputPdfPath: savePath,
      });
      if (ok) return { canceled: false, path: savePath };

      exportBillToJsPdf(bill, settings, logoDataUri);
      return { canceled: false, path: defaultFileName };
    }

    const res = await viteRpc<{
      canceled: boolean;
      ok?: boolean;
      path?: string;
      fallback?: boolean;
    }>("export_pdf", { html, defaultFileName }, 120000);

    if (res.ok) {
      if (res.data.canceled) return { canceled: true };
      if (res.data.ok) return { canceled: false, path: res.data.path };
    }

    exportBillToJsPdf(bill, settings, logoDataUri);
    return { canceled: false, path: defaultFileName };
  },

  async openExternalUrl(url: string): Promise<void> {
    if (!url) return;
    if (isTauriRuntime()) {
      try {
        const { openUrl } = await import("@tauri-apps/plugin-opener");
        await openUrl(url);
        return;
      } catch {
        // fallback below
      }
    }
    window.open(url, "_blank", "noopener,noreferrer");
  },

  async downloadUpdateAsset(
    url: string,
    fileName: string,
    totalSize: number,
    onProgress?: (progress: UpdateDownloadProgress) => void
  ): Promise<{ mode: "native"; path: string } | { mode: "browser" }> {
    if (isTauriRuntime()) {
      let unlisten: (() => void) | undefined;
      try {
        if (onProgress) {
          const { listen } = await import("@tauri-apps/api/event");
          unlisten = await listen<UpdateDownloadProgress>(
            "update-download-progress",
            (event) => {
              if (event.payload) onProgress(event.payload);
            }
          );
        }
        const savedPath = await tauriInvoke<string>("download_update_asset", {
          url,
          fileName,
          totalSize,
        });
        return { mode: "native", path: savedPath };
      } finally {
        unlisten?.();
      }
    }

    let pollTimer: number | undefined;
    try {
      if (onProgress) {
        pollTimer = window.setInterval(async () => {
          const prog = await viteRpc<UpdateDownloadProgress>(
            "get_download_progress",
            {},
            3000
          );
          if (prog.ok && prog.data) {
            onProgress(prog.data);
          }
        }, 200);
      }
      const res = await viteRpc<string>(
        "download_update_asset",
        { url, fileName, totalSize },
        600000
      );
      if (res.ok && res.data) {
        onProgress?.({
          downloaded: totalSize || 1,
          total: totalSize || 1,
          percent: 100,
        });
        return { mode: "native", path: res.data };
      }
    } finally {
      if (pollTimer !== undefined) {
        window.clearInterval(pollTimer);
      }
    }

    await this.openExternalUrl(url);
    return { mode: "browser" };
  },

  async launchDownloadedUpdate(filePath: string): Promise<void> {
    if (!filePath) return;
    if (isTauriRuntime()) {
      await tauriInvoke("launch_downloaded_update", { filePath });
      return;
    }
    const res = await viteRpc("launch_downloaded_update", { filePath });
    if (!res.ok) {
      throw new Error("Unable to launch downloaded installer.");
    }
  },

  async revealInFolder(filePath: string): Promise<void> {
    if (!filePath) return;
    if (isTauriRuntime()) {
      await tauriInvoke("reveal_in_folder", { filePath });
      return;
    }
    await viteRpc("reveal_in_folder", { filePath });
  },

  async forceCloseWindow(): Promise<void> {
    if (isTauriRuntime()) {
      await tauriInvoke("force_close_window");
    } else {
      window.close();
    }
  },
};

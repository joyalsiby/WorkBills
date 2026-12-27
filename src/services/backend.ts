import {
  Bill,
  DensityMode,
  Settings,
  ThemeMode,
  UpdateDownloadProgress,
  WorkspaceBundle,
  WorkspacePrefs,
} from "../types";
import { exportBillToJsPdf, generateBillHtml } from "../utils/exportHtml";
import { buildSmartExportFilename } from "../utils/invoiceMeta";
import { sanitizeExternalUrl } from "../utils/sanitize";

const UI_PREFS_KEY = "workbills_ui_prefs_v2";
const FALLBACK_SETTINGS_KEY = "workbills_fallback_settings_v2";
const FALLBACK_WORKSPACE_KEY = "workbills_fallback_workspace_v2";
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

function loadFallbackWorkspace(): WorkspacePrefs {
  try {
    const raw = localStorage.getItem(FALLBACK_WORKSPACE_KEY);
    return raw ? (JSON.parse(raw) as WorkspacePrefs) : {};
  } catch {
    return {};
  }
}

function saveFallbackWorkspace(workspace: WorkspacePrefs) {
  try {
    localStorage.setItem(FALLBACK_WORKSPACE_KEY, JSON.stringify(workspace));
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

  async saveSettings(settings: Partial<Settings>): Promise<void> {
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

  async getWorkspaceData(storagePath: string): Promise<WorkspaceBundle> {
    if (isTauriRuntime()) {
      return tauriInvoke<WorkspaceBundle>("get_workspace_data", { storagePath });
    }
    const res = await viteRpc<WorkspaceBundle>("get_workspace_data", {
      storagePath,
    });
    if (res.ok && res.data) {
      return res.data;
    }
    const bills = loadFallbackBills().sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const workspace = loadFallbackWorkspace();
    return {
      dbPath: "Browser Local Storage (workbills.db)",
      dbSizeBytes: 0,
      migratedBillCount: 0,
      backupDir: null,
      workspace,
      history: bills,
    };
  },

  async saveWorkspacePrefs(
    storagePath: string,
    workspace: WorkspacePrefs
  ): Promise<void> {
    if (isTauriRuntime()) {
      await tauriInvoke("save_workspace_prefs", { storagePath, workspace });
      return;
    }
    const res = await viteRpc("save_workspace_prefs", {
      storagePath,
      workspace,
    });
    if (!res.ok) {
      saveFallbackWorkspace(workspace);
    }
  },

  async exportWorkspaceBackup(
    storagePath: string,
    fallbackPayload?: { workspace: WorkspacePrefs; bills: Bill[] }
  ): Promise<{ canceled: boolean; path?: string }> {
    const dateStamp = new Date().toISOString().split("T")[0];
    const defaultFileName = `workbills-backup-${dateStamp}.json`;

    if (isTauriRuntime()) {
      const { save } = await import("@tauri-apps/plugin-dialog");
      const savePath = await save({
        title: "Export WorkBills JSON Backup",
        defaultPath: defaultFileName,
        filters: [{ name: "JSON Backup", extensions: ["json"] }],
      });
      if (!savePath) return { canceled: true };
      await tauriInvoke("export_workspace_backup", {
        storagePath,
        outputPath: savePath,
      });
      return { canceled: false, path: savePath };
    }

    const res = await viteRpc<{ canceled: boolean; path?: string }>(
      "export_workspace_backup",
      { storagePath, defaultFileName },
      120000
    );
    if (res.ok) return res.data;

    const payload = JSON.stringify(
      {
        format: "workbills-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        workspace: fallbackPayload?.workspace || loadFallbackWorkspace(),
        bills: fallbackPayload?.bills || loadFallbackBills(),
      },
      null,
      2
    );
    downloadBlob(
      new Blob([payload], { type: "application/json;charset=utf-8;" }),
      defaultFileName
    );
    return { canceled: false, path: defaultFileName };
  },

  async importWorkspaceBackup(storagePath: string): Promise<{
    canceled: boolean;
    importedBills?: number;
    importedWorkspace?: boolean;
    path?: string;
  }> {
    if (isTauriRuntime()) {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const picked = await open({
        directory: false,
        multiple: false,
        title: "Import WorkBills JSON Backup",
        filters: [{ name: "JSON Files", extensions: ["json"] }],
      });
      if (typeof picked !== "string" || !picked.trim()) {
        return { canceled: true };
      }
      const res = await tauriInvoke<{
        importedBills: number;
        importedWorkspace: boolean;
      }>("import_workspace_backup", {
        storagePath,
        inputPath: picked.trim(),
      });
      return { canceled: false, path: picked.trim(), ...res };
    }

    const res = await viteRpc<{
      canceled: boolean;
      importedBills?: number;
      importedWorkspace?: boolean;
      path?: string;
    }>("import_workspace_backup", { storagePath }, 120000);
    if (res.ok) return res.data;

    // Browser fallback file picker
    return new Promise((resolve, reject) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve({ canceled: true });
          return;
        }
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          let importedBills = 0;
          let importedWorkspace = false;
          const currentBills = loadFallbackBills();
          const byId = new Map<string, Bill>(currentBills.map((b) => [b.id, b]));

          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            if (parsed.workspace && typeof parsed.workspace === "object") {
              saveFallbackWorkspace(parsed.workspace as WorkspacePrefs);
              importedWorkspace = true;
            }
            if (Array.isArray(parsed.bills)) {
              for (const b of parsed.bills as Bill[]) {
                if (b?.id) {
                  byId.set(b.id, b);
                  importedBills += 1;
                }
              }
            } else if (parsed.id && parsed.date) {
              byId.set(parsed.id, parsed as Bill);
              importedBills = 1;
            }
          } else if (Array.isArray(parsed)) {
            for (const b of parsed as Bill[]) {
              if (b?.id) {
                byId.set(b.id, b);
                importedBills += 1;
              }
            }
          }
          saveFallbackBills(Array.from(byId.values()));
          resolve({
            canceled: false,
            importedBills,
            importedWorkspace,
            path: file.name,
          });
        } catch (err) {
          reject(err);
        }
      };
      input.click();
    });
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
    const defaultFileName = buildSmartExportFilename(bill, "html");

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
    const defaultFileName = buildSmartExportFilename(bill, "pdf");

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
    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) return;
    if (isTauriRuntime()) {
      try {
        const { openUrl } = await import("@tauri-apps/plugin-opener");
        await openUrl(safeUrl);
        return;
      } catch {
        // fallback below
      }
    }
    window.open(safeUrl, "_blank", "noopener,noreferrer");
  },

  async fetchLatestReleasePayload(): Promise<Record<string, unknown> | null> {
    if (isTauriRuntime()) {
      return tauriInvoke<Record<string, unknown>>("fetch_latest_release");
    }
    const res = await viteRpc<Record<string, unknown>>(
      "fetch_latest_release",
      {},
      15000
    );
    if (res.ok && res.data) {
      return res.data;
    }
    return null;
  },

  async downloadUpdateAsset(
    url: string,
    fileName: string,
    totalSize: number,
    onProgress?: (progress: UpdateDownloadProgress) => void,
    options?: { silent?: boolean }
  ): Promise<
    { mode: "native"; path: string } | { mode: "browser" } | { mode: "skipped" }
  > {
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

    if (options?.silent) {
      return { mode: "skipped" };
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

/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActiveView,
  Bill,
  BillingCycle,
  Client,
  DensityMode,
  NewBillOptions,
  ReleaseAsset,
  Settings,
  SettingsSection,
  TaskTemplate,
  ThemeMode,
  UpdateDownloadProgress,
  UpdateInfo,
  UpdateStatus,
  WorkspacePrefs,
} from "../types";
import {
  DEFAULT_BILLING_SCHEDULE,
  extractYmd,
  normalizeBillingSchedule,
  normalizeDateRange,
  ymdToNoonIso,
} from "../utils/billingDates";
import {
  DEFAULT_EXPORT_OPTIONS,
  DEFAULT_INVOICE_DEFAULTS,
  DEFAULT_INVOICE_NUMBERING,
  DEFAULT_SENDER_PROFILE,
  computeDueDateYmd,
  computeNextSequenceNumber,
  deriveClientCode,
  extractTrailingSequence,
  formatInvoiceNumberFromPattern,
  formatLinkedInvoiceTitle,
  getSequenceScopeKey,
  normalizeExportOptions,
  normalizeInvoiceDefaults,
  normalizeInvoiceNumbering,
  normalizeSenderProfile,
} from "../utils/invoiceMeta";
import {
  backendService,
  loadUiPrefs,
  saveUiPrefs,
} from "../services/backend";
import {
  APP_VERSION,
  RELEASES_PAGE_URL,
  fetchLatestRelease,
} from "../utils/updater";

const UPDATE_LAST_CHECKED_KEY = "workbills_update_last_checked_v2";

export const UI_ZOOM_MIN = 75;
export const UI_ZOOM_MAX = 150;
export const UI_ZOOM_STEP = 5;
export const UI_ZOOM_DEFAULT = 100;

export function clampUiScale(value: number): number {
  const rounded = Math.round(value);
  return Math.min(UI_ZOOM_MAX, Math.max(UI_ZOOM_MIN, rounded));
}

export type NavigationTarget =
  | "dashboard"
  | "settings"
  | "history"
  | "clients"
  | "templates"
  | "new-bill"
  | { type: "bill"; bill: Bill }
  | "app-close";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** Optional local file path (e.g. exported PDF/HTML/JSON) shown as a clickable link in the toast. */
  filePath?: string;
  /** Optional primary action button rendered in the toast banner (e.g. Install Now). */
  action?: ToastAction;
  /** Optional auto-dismiss timeout in milliseconds. */
  durationMs?: number;
}

interface AppContextType {
  currentBill: Bill | null;
  settings: Settings;
  defaultStoragePath: string;
  dbPath: string;
  dbSizeBytes: number;
  history: Bill[];
  exportJsonBackup: () => Promise<void>;
  importJsonBackup: () => Promise<void>;
  revealDatabaseFile: () => Promise<void>;
  activeView: ActiveView;
  settingsSection: SettingsSection;
  setSettingsSection: (section: SettingsSection) => void;
  hasUnsavedChanges: boolean;
  pendingNavigation: NavigationTarget | null;
  theme: ThemeMode;
  density: DensityMode;
  uiScale: number;
  sidebarCollapsed: boolean;
  toastMessage: string | null;
  toastFilePath: string | null;
  toastAction: ToastAction | null;
  deletedUndoBill: Bill | null;
  showToast: (msg: string, options?: ToastOptions) => void;
  dismissToast: () => void;
  pauseToastTimer: () => void;
  resumeToastTimer: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setDensityMode: (mode: DensityMode) => void;
  toggleDensity: () => void;
  setUiScaleValue: (scale: number, silent?: boolean) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  cycleUiScale: () => void;
  toggleSidebar: () => void;
  requestNavigation: (target: NavigationTarget) => void;
  confirmNavigation: () => void;
  cancelNavigation: () => void;
  setActiveView: (view: ActiveView) => void;
  setCurrentBill: (bill: Bill | null) => void;
  updateSettings: (settings: Partial<Settings>, silent?: boolean) => Promise<void>;
  refreshHistory: (overridePath?: string) => Promise<void>;
  saveCurrentBill: () => Promise<void>;
  newBillModalOpen: boolean;
  closeNewBillModal: () => void;
  createNewBill: () => void;
  createNewBillWithOptions: (options: NewBillOptions) => void;
  previewNextInvoiceNumber: (billingDateYmd: string, clientCode?: string) => string;
  previewLinkedTitle: (params: {
    invoiceNumber: string;
    billingDateYmd: string;
    billingCycle?: BillingCycle;
    periodStart?: string;
    periodEnd?: string;
    clientName?: string;
  }) => string;
  saveClient: (client: Client, makeDefault?: boolean) => Promise<Client>;
  deleteClient: (clientId: string) => Promise<void>;
  setDefaultClient: (clientId?: string) => Promise<void>;
  saveTaskTemplate: (
    template: TaskTemplate,
    previousKey?: string
  ) => Promise<TaskTemplate>;
  deleteTaskTemplate: (key: string) => Promise<void>;
  duplicateTaskTemplate: (template: TaskTemplate) => Promise<TaskTemplate>;
  duplicateBill: (bill: Bill) => void;
  deleteBill: (id: string) => Promise<void>;
  undoDeleteBill: () => Promise<void>;
  appVersion: string;
  updateStatus: UpdateStatus;
  updateInfo: UpdateInfo | null;
  updateError: string | null;
  lastCheckedAt: string | null;
  downloadProgress: UpdateDownloadProgress | null;
  downloadedPath: string | null;
  downloadedAssetName: string | null;
  checkForUpdates: (manual?: boolean) => Promise<void>;
  downloadUpdate: (asset?: ReleaseAsset) => Promise<void>;
  installDownloadedUpdate: () => Promise<void>;
  revealDownloadedUpdate: () => Promise<void>;
}

const APP_PREF_KEYS: (keyof Settings)[] = [
  "storagePath",
  "logoPath",
  "theme",
  "density",
  "uiScale",
  "autoCheckUpdates",
  "autoDownloadUpdates",
];

const WORKSPACE_PREF_KEYS: (keyof WorkspacePrefs)[] = [
  "currencySymbol",
  "defaultClientId",
  "billingSchedule",
  "senderProfile",
  "clients",
  "invoiceNumbering",
  "invoiceDefaults",
  "exportOptions",
  "taskTemplates",
];

function extractAppPrefs(s: Settings): Partial<Settings> {
  return {
    storagePath: s.storagePath,
    logoPath: s.logoPath,
    theme: s.theme,
    density: s.density,
    uiScale: s.uiScale,
    autoCheckUpdates: s.autoCheckUpdates,
    autoDownloadUpdates: s.autoDownloadUpdates,
  };
}

function extractWorkspacePrefs(s: Settings): WorkspacePrefs {
  return {
    currencySymbol: s.currencySymbol,
    defaultClientId: s.defaultClientId,
    billingSchedule: s.billingSchedule,
    senderProfile: s.senderProfile,
    clients: s.clients,
    invoiceNumbering: s.invoiceNumbering,
    invoiceDefaults: s.invoiceDefaults,
    exportOptions: s.exportOptions,
    taskTemplates: s.taskTemplates,
  };
}

const defaultSettings: Settings = {
  currencySymbol: "$",
  storagePath: "",
  logoPath: "",
  theme: "dark",
  density: "comfortable",
  autoCheckUpdates: true,
  autoDownloadUpdates: true,
  billingSchedule: DEFAULT_BILLING_SCHEDULE,
  senderProfile: DEFAULT_SENDER_PROFILE,
  clients: [],
  defaultClientId: "",
  invoiceNumbering: DEFAULT_INVOICE_NUMBERING,
  invoiceDefaults: DEFAULT_INVOICE_DEFAULTS,
  exportOptions: DEFAULT_EXPORT_OPTIONS,
  taskTemplates: [],
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initialPrefs = loadUiPrefs();
  const [currentBill, _setCurrentBill] = useState<Bill | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>("dashboard");
  const [settingsSection, setSettingsSection] =
    useState<SettingsSection>("business");
  const [settings, setSettings] = useState<Settings>({
    ...defaultSettings,
    theme: initialPrefs.theme,
    density: initialPrefs.density,
  });
  const [defaultStoragePath, setDefaultStoragePath] = useState<string>("");
  const [dbPath, setDbPath] = useState<string>("");
  const [dbSizeBytes, setDbSizeBytes] = useState<number>(0);
  const [history, setHistory] = useState<Bill[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingNavigation, setPendingNavigation] =
    useState<NavigationTarget | null>(null);
  const [newBillModalOpen, setNewBillModalOpen] = useState(false);

  const [theme, setThemeState] = useState<ThemeMode>(initialPrefs.theme);
  const [density, setDensityState] = useState<DensityMode>(
    initialPrefs.density
  );
  const [uiScale, setUiScale] = useState<number>(
    clampUiScale(initialPrefs.uiScale || 105)
  );
  const uiScaleRef = useRef<number>(uiScale);
  useEffect(() => {
    uiScaleRef.current = uiScale;
  }, [uiScale]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    initialPrefs.sidebarCollapsed
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastFilePath, setToastFilePath] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  const [deletedUndoBill, setDeletedUndoBill] = useState<Bill | null>(null);

  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>("idle");
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(UPDATE_LAST_CHECKED_KEY);
    } catch {
      return null;
    }
  });
  const [downloadProgress, setDownloadProgress] =
    useState<UpdateDownloadProgress | null>(null);
  const [downloadedPath, setDownloadedPath] = useState<string | null>(null);
  const [downloadedAssetName, setDownloadedAssetName] = useState<string | null>(
    null
  );
  const updateStatusRef = useRef<UpdateStatus>(updateStatus);
  useEffect(() => {
    updateStatusRef.current = updateStatus;
  }, [updateStatus]);

  const savedSnapshot = useRef<string>("");
  const toastTimerRef = useRef<number | null>(null);
  const toastRemainingRef = useRef<number>(3800);
  const toastStartedAtRef = useRef<number>(0);
  const toastKeyRef = useRef<number>(0);
  const settingsRef = useRef<Settings>(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const scheduleToastDismiss = useCallback((durationMs: number, key: number) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastRemainingRef.current = durationMs;
    toastStartedAtRef.current = Date.now();
    toastTimerRef.current = window.setTimeout(() => {
      if (toastKeyRef.current !== key) return;
      toastTimerRef.current = null;
      setToastMessage(null);
      setToastFilePath(null);
      setToastAction(null);
      setDeletedUndoBill(null);
    }, durationMs);
  }, []);

  const showToast = useCallback(
    (msg: string, options?: ToastOptions) => {
      const nextKey = toastKeyRef.current + 1;
      toastKeyRef.current = nextKey;
      const cleanPath = options?.filePath?.trim() || null;
      const action = options?.action || null;
      const durationMs =
        options?.durationMs ?? (cleanPath || action ? 8000 : 3800);
      setDeletedUndoBill(null);
      setToastMessage(msg);
      setToastFilePath(cleanPath);
      setToastAction(action);
      scheduleToastDismiss(durationMs, nextKey);
    },
    [scheduleToastDismiss]
  );

  const pauseToastTimer = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
      const elapsed = Date.now() - toastStartedAtRef.current;
      toastRemainingRef.current = Math.max(
        1800,
        toastRemainingRef.current - elapsed
      );
    }
  }, []);

  const resumeToastTimer = useCallback(() => {
    if (toastTimerRef.current !== null) return;
    const key = toastKeyRef.current;
    scheduleToastDismiss(Math.max(1800, toastRemainingRef.current), key);
  }, [scheduleToastDismiss]);

  const dismissToast = useCallback(() => {
    toastKeyRef.current += 1;
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
    setToastFilePath(null);
    setToastAction(null);
    setDeletedUndoBill(null);
  }, []);

  // Apply root font scaling
  useEffect(() => {
    const basePx = Math.round(((16 * uiScale) / 100) * 10) / 10;
    document.documentElement.style.fontSize = `${basePx}px`;
  }, [uiScale]);

  // Apply density class on <html> so portaled dialogs, selects & date pickers inherit CSS vars
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("app-density-compact", density === "compact");
    root.classList.toggle("app-density-comfortable", density !== "compact");
  }, [density]);

  // Apply dark/light/system class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const isDark =
        theme === "dark" ||
        (theme === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", isDark);
    };
    apply();
    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  }, [theme]);

  // Keep dbPath & dbSizeBytes fresh whenever the user opens Settings
  useEffect(() => {
    if (activeView !== "settings") return;
    let active = true;
    backendService
      .getWorkspaceData(settingsRef.current.storagePath)
      .then((bundle) => {
        if (!active) return;
        setDbPath(bundle.dbPath || "");
        setDbSizeBytes(bundle.dbSizeBytes || 0);
      })
      .catch(() => {
        // ignore transient refresh failure
      });
    return () => {
      active = false;
    };
  }, [activeView]);

  const setCurrentBill = useCallback((bill: Bill | null) => {
    _setCurrentBill(bill);
    savedSnapshot.current = bill ? JSON.stringify(bill) : "";
    setHasUnsavedChanges(false);
  }, []);

  const setCurrentBillDirty = useCallback((bill: Bill | null) => {
    _setCurrentBill(bill);
    const snap = bill ? JSON.stringify(bill) : "";
    setHasUnsavedChanges(snap !== savedSnapshot.current);
  }, []);

  const applyWorkspaceBundle = useCallback(
    (
      baseSettings: Settings,
      bundle: {
        dbPath: string;
        dbSizeBytes: number;
        migratedBillCount: number;
        backupDir: string | null;
        workspace: WorkspacePrefs;
        history: Bill[];
      }
    ): Settings => {
      const ws = bundle.workspace || {};
      const merged: Settings = {
        ...baseSettings,
        currencySymbol: ws.currencySymbol || baseSettings.currencySymbol || "$",
        defaultClientId:
          ws.defaultClientId !== undefined
            ? ws.defaultClientId
            : baseSettings.defaultClientId || "",
        billingSchedule: normalizeBillingSchedule(
          ws.billingSchedule || baseSettings.billingSchedule
        ),
        senderProfile: normalizeSenderProfile(
          ws.senderProfile || baseSettings.senderProfile
        ),
        clients: Array.isArray(ws.clients)
          ? ws.clients
          : baseSettings.clients || [],
        invoiceNumbering: normalizeInvoiceNumbering(
          ws.invoiceNumbering || baseSettings.invoiceNumbering
        ),
        invoiceDefaults: normalizeInvoiceDefaults(
          ws.invoiceDefaults || baseSettings.invoiceDefaults
        ),
        exportOptions: normalizeExportOptions(
          ws.exportOptions || baseSettings.exportOptions
        ),
        taskTemplates: Array.isArray(ws.taskTemplates)
          ? ws.taskTemplates
          : baseSettings.taskTemplates || [],
      };
      settingsRef.current = merged;
      setSettings(merged);
      setHistory(bundle.history || []);
      setDbPath(bundle.dbPath || "");
      setDbSizeBytes(bundle.dbSizeBytes || 0);
      return merged;
    },
    []
  );

  const refreshHistory = useCallback(
    async (overridePath?: string) => {
      const targetPath =
        overridePath !== undefined ? overridePath : settingsRef.current.storagePath;
      const bundle = await backendService.getWorkspaceData(targetPath);
      applyWorkspaceBundle(settingsRef.current, bundle);
    },
    [applyWorkspaceBundle]
  );

  const exportJsonBackup = useCallback(async () => {
    try {
      const cur = settingsRef.current;
      const res = await backendService.exportWorkspaceBackup(cur.storagePath, {
        workspace: extractWorkspacePrefs(cur),
        bills: history,
      });
      if (!res.canceled) {
        showToast("Exported JSON backup successfully.", {
          filePath: res.path,
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to export JSON backup.";
      showToast(msg);
    }
  }, [history, showToast]);

  const importJsonBackup = useCallback(async () => {
    try {
      const targetPath = settingsRef.current.storagePath;
      const res = await backendService.importWorkspaceBackup(targetPath);
      if (res.canceled) return;
      const bundle = await backendService.getWorkspaceData(targetPath);
      applyWorkspaceBundle(settingsRef.current, bundle);
      const count = res.importedBills || 0;
      showToast(
        `Imported ${count} ${count === 1 ? "bill" : "bills"}${
          res.importedWorkspace ? " & workspace preferences" : ""
        } into workbills.db.`
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to import JSON backup.";
      showToast(msg);
    }
  }, [applyWorkspaceBundle, showToast]);

  const revealDatabaseFile = useCallback(async () => {
    if (!dbPath || dbPath.startsWith("Browser")) {
      showToast("Database file is stored in Browser Local Storage.");
      return;
    }
    try {
      await backendService.revealInFolder(dbPath);
    } catch {
      showToast("Could not open database folder.");
    }
  }, [dbPath, showToast]);

  const updateInfoRef = useRef<UpdateInfo | null>(updateInfo);
  useEffect(() => {
    updateInfoRef.current = updateInfo;
  }, [updateInfo]);

  const hasUnsavedChangesRef = useRef(hasUnsavedChanges);
  useEffect(() => {
    hasUnsavedChangesRef.current = hasUnsavedChanges;
  }, [hasUnsavedChanges]);

  const downloadedPathRef = useRef(downloadedPath);
  useEffect(() => {
    downloadedPathRef.current = downloadedPath;
  }, [downloadedPath]);

  const isCheckingUpdatesRef = useRef<boolean>(false);
  const lastAutoCheckMsRef = useRef<number>((() => {
    try {
      const saved = localStorage.getItem(UPDATE_LAST_CHECKED_KEY);
      if (saved) {
        const ms = Date.parse(saved);
        if (Number.isFinite(ms)) return ms;
      }
    } catch {
      // ignore
    }
    return 0;
  })());

  const launchInstallerAtPath = useCallback(
    async (targetPath: string) => {
      if (!targetPath) return;
      if (hasUnsavedChangesRef.current) {
        showToast(
          "Save or discard your active bill before running the installer."
        );
        return;
      }
      try {
        await backendService.launchDownloadedUpdate(targetPath);
        showToast("Launching WorkBills installer...");
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to launch installer.";
        setUpdateError(msg);
        showToast(msg);
      }
    },
    [showToast]
  );

  const downloadUpdateInternal = useCallback(
    async (
      asset?: ReleaseAsset,
      options?: { silent?: boolean; infoOverride?: UpdateInfo }
    ) => {
      const silent = Boolean(options?.silent);
      const activeInfo = options?.infoOverride || updateInfoRef.current;
      const target = asset || activeInfo?.recommendedAsset || null;
      if (!target) {
        if (!silent) {
          await backendService.openExternalUrl(
            activeInfo?.releaseUrl || RELEASES_PAGE_URL
          );
        }
        return;
      }
      if (updateStatusRef.current === "downloading") return;

      setUpdateError(null);
      setUpdateStatus("downloading");
      setDownloadedPath(null);
      setDownloadedAssetName(target.name);
      setDownloadProgress({
        downloaded: 0,
        total: target.size,
        percent: 0,
      });

      try {
        const res = await backendService.downloadUpdateAsset(
          target.downloadUrl,
          target.name,
          target.size,
          (progress) => setDownloadProgress(progress),
          { silent }
        );
        if (res.mode === "native") {
          setDownloadedPath(res.path);
          setUpdateStatus("downloaded");
          const verLabel = activeInfo?.latestVersion
            ? `WorkBills v${activeInfo.latestVersion}`
            : target.name;
          showToast(
            silent
              ? `${verLabel} is ready to install.`
              : `Downloaded ${target.name}`,
            {
              filePath: res.path,
              action: {
                label: "Install Now",
                onClick: () => {
                  launchInstallerAtPath(res.path);
                },
              },
              durationMs: 10000,
            }
          );
        } else if (res.mode === "skipped") {
          setUpdateStatus("available");
          setDownloadProgress(null);
        } else {
          setUpdateStatus("available");
          setDownloadProgress(null);
          if (!silent) {
            showToast(`Started browser download for ${target.name}`);
          }
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to download update.";
        setUpdateStatus("available");
        setDownloadProgress(null);
        if (!silent) {
          setUpdateError(msg);
          showToast(msg);
        }
      }
    },
    [showToast, launchInstallerAtPath]
  );

  const downloadUpdate = useCallback(
    async (asset?: ReleaseAsset) => {
      await downloadUpdateInternal(asset, { silent: false });
    },
    [downloadUpdateInternal]
  );

  const checkForUpdates = useCallback(
    async (manual = true) => {
      if (
        isCheckingUpdatesRef.current ||
        updateStatusRef.current === "checking" ||
        updateStatusRef.current === "downloading"
      ) {
        return;
      }
      if (!manual && typeof navigator !== "undefined" && !navigator.onLine) {
        return;
      }
      isCheckingUpdatesRef.current = true;
      if (manual) {
        setUpdateStatus("checking");
        setUpdateError(null);
      }
      try {
        const info = await fetchLatestRelease(APP_VERSION);
        const now = Date.now();
        lastAutoCheckMsRef.current = now;
        const nowIso = new Date(now).toISOString();
        setLastCheckedAt(nowIso);
        try {
          localStorage.setItem(UPDATE_LAST_CHECKED_KEY, nowIso);
        } catch {
          // ignore
        }
        setUpdateInfo(info);
        if (info.hasUpdate) {
          const alreadyDownloadedSameVersion =
            Boolean(downloadedPathRef.current) &&
            Boolean(
              info.recommendedAsset &&
                downloadedPathRef.current
                  ?.toLowerCase()
                  .endsWith(info.recommendedAsset.name.toLowerCase())
            );
          if (alreadyDownloadedSameVersion) {
            setUpdateStatus("downloaded");
            if (manual) {
              showToast(`WorkBills v${info.latestVersion} is ready to install.`, {
                filePath: downloadedPathRef.current || undefined,
                action: {
                  label: "Install Now",
                  onClick: () => {
                    if (downloadedPathRef.current) {
                      launchInstallerAtPath(downloadedPathRef.current);
                    }
                  },
                },
                durationMs: 10000,
              });
            }
            return;
          }

          setUpdateStatus("available");
          const shouldAutoDownload =
            settingsRef.current.autoDownloadUpdates !== false &&
            Boolean(info.recommendedAsset);

          if (!manual && shouldAutoDownload && info.recommendedAsset) {
            // Silently download the recommended installer in the background
            void downloadUpdateInternal(info.recommendedAsset, {
              silent: true,
              infoOverride: info,
            });
          } else if (manual) {
            showToast(`WorkBills v${info.latestVersion} is available.`);
          }
        } else {
          setUpdateStatus("up-to-date");
          setDownloadedPath(null);
          setDownloadedAssetName(null);
          setDownloadProgress(null);
          if (manual) {
            showToast(`WorkBills v${APP_VERSION} is up to date.`);
          }
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Unable to check for updates.";
        if (manual) {
          setUpdateStatus("error");
          setUpdateError(msg);
          showToast(msg);
        }
      } finally {
        isCheckingUpdatesRef.current = false;
      }
    },
    [showToast, downloadUpdateInternal, launchInstallerAtPath]
  );

  const checkForUpdatesRef = useRef(checkForUpdates);
  useEffect(() => {
    checkForUpdatesRef.current = checkForUpdates;
  }, [checkForUpdates]);

  const installDownloadedUpdate = useCallback(async () => {
    if (!downloadedPath) return;
    await launchInstallerAtPath(downloadedPath);
  }, [downloadedPath, launchInstallerAtPath]);

  const revealDownloadedUpdate = useCallback(async () => {
    if (!downloadedPath) return;
    try {
      await backendService.revealInFolder(downloadedPath);
    } catch {
      showToast("Could not open Downloads folder.");
    }
  }, [downloadedPath, showToast]);

  // Load machine-local app preferences & workspace SQLite database once on mount
  useEffect(() => {
    let cancelled = false;
    let autoCheckTimer: number | undefined;
    const loadAppData = async () => {
      const [defPath, savedSettings] = await Promise.all([
        backendService.getDefaultStoragePath(),
        backendService.getSettings(),
      ]);
      setDefaultStoragePath(defPath);

      const prefs = loadUiPrefs();
      let appSettings: Settings = {
        ...defaultSettings,
        theme: prefs.theme,
        density: prefs.density,
      };

      let hadLegacyWorkspaceKeysInSettings = false;
      if (savedSettings) {
        hadLegacyWorkspaceKeysInSettings = WORKSPACE_PREF_KEYS.some(
          (k) => savedSettings[k] !== undefined
        );
        appSettings = {
          ...appSettings,
          storagePath: savedSettings.storagePath || "",
          logoPath: savedSettings.logoPath || "",
          theme: savedSettings.theme || appSettings.theme,
          density: savedSettings.density || appSettings.density,
          uiScale: savedSettings.uiScale,
          autoCheckUpdates: savedSettings.autoCheckUpdates,
          autoDownloadUpdates: savedSettings.autoDownloadUpdates,
        };
        if (savedSettings.theme) {
          setThemeState(savedSettings.theme);
          saveUiPrefs({ theme: savedSettings.theme });
        }
        if (savedSettings.density) {
          setDensityState(savedSettings.density);
          saveUiPrefs({ density: savedSettings.density });
        }
        if (
          typeof savedSettings.uiScale === "number" &&
          Number.isFinite(savedSettings.uiScale)
        ) {
          const clamped = clampUiScale(savedSettings.uiScale);
          setUiScale(clamped);
          uiScaleRef.current = clamped;
          saveUiPrefs({ uiScale: clamped });
        }
      }

      const bundle = await backendService.getWorkspaceData(
        appSettings.storagePath
      );
      const merged = applyWorkspaceBundle(appSettings, bundle);

      // Once workspace prefs have been seeded into workbills.db, keep settings.json clean (app prefs only)
      if (hadLegacyWorkspaceKeysInSettings) {
        await backendService.saveSettings(extractAppPrefs(merged));
      }

      if (bundle.migratedBillCount > 0) {
        showToast(
          `Migrated ${bundle.migratedBillCount} legacy ${
            bundle.migratedBillCount === 1 ? "bill" : "bills"
          } to workbills.db (originals backed up in legacy-json-backup).`
        );
      }

      if (!cancelled && merged.autoCheckUpdates !== false) {
        const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
        const elapsedSinceLastCheck = Date.now() - lastAutoCheckMsRef.current;
        if (
          lastAutoCheckMsRef.current === 0 ||
          elapsedSinceLastCheck >= TWELVE_HOURS_MS
        ) {
          autoCheckTimer = window.setTimeout(() => {
            if (!cancelled) {
              void checkForUpdatesRef.current(false);
            }
          }, 4000);
        }
      }
    };
    loadAppData();
    return () => {
      cancelled = true;
      if (autoCheckTimer !== undefined) {
        window.clearTimeout(autoCheckTimer);
      }
    };
  }, [applyWorkspaceBundle, showToast]);

  // Periodic background re-check (every 12 hours) + check when returning online (min 6h cooldown)
  useEffect(() => {
    if (settings.autoCheckUpdates === false) return;
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
    const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

    const intervalId = window.setInterval(() => {
      if (settingsRef.current.autoCheckUpdates === false) return;
      if (Date.now() - lastAutoCheckMsRef.current < TWELVE_HOURS_MS) return;
      void checkForUpdatesRef.current(false);
    }, TWELVE_HOURS_MS);

    const handleOnline = () => {
      if (settingsRef.current.autoCheckUpdates === false) return;
      const elapsed = Date.now() - lastAutoCheckMsRef.current;
      if (lastAutoCheckMsRef.current === 0 || elapsed >= SIX_HOURS_MS) {
        void checkForUpdatesRef.current(false);
      }
    };

    window.addEventListener("online", handleOnline);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("online", handleOnline);
    };
  }, [settings.autoCheckUpdates]);

  const updateSettings = useCallback(
    async (newSettings: Partial<Settings>, silent = false) => {
      const prev = settingsRef.current;
      const appChanged = APP_PREF_KEYS.some(
        (k) => newSettings[k] !== undefined
      );
      const workspaceChanged = WORKSPACE_PREF_KEYS.some(
        (k) => newSettings[k] !== undefined
      );

      // Switching storage folder loads that folder's workbills.db completely
      if (
        newSettings.storagePath !== undefined &&
        newSettings.storagePath !== prev.storagePath
      ) {
        const nextBase: Settings = {
          ...defaultSettings,
          storagePath: newSettings.storagePath,
          logoPath: prev.logoPath,
          theme: prev.theme,
          density: prev.density,
          uiScale: prev.uiScale,
          autoCheckUpdates: prev.autoCheckUpdates,
          autoDownloadUpdates: prev.autoDownloadUpdates,
        };
        await backendService.saveSettings(extractAppPrefs(nextBase));
        const bundle = await backendService.getWorkspaceData(
          nextBase.storagePath
        );
        applyWorkspaceBundle(nextBase, bundle);
        if (!silent) {
          if (bundle.migratedBillCount > 0) {
            showToast(
              `Switched storage & migrated ${bundle.migratedBillCount} legacy ${
                bundle.migratedBillCount === 1 ? "bill" : "bills"
              } to workbills.db.`
            );
          } else {
            showToast("Storage folder updated.");
          }
        }
        return;
      }

      const updated: Settings = {
        ...prev,
        ...newSettings,
        billingSchedule: normalizeBillingSchedule({
          ...(prev.billingSchedule || DEFAULT_BILLING_SCHEDULE),
          ...(newSettings.billingSchedule || {}),
        }),
        senderProfile: normalizeSenderProfile({
          ...(prev.senderProfile || DEFAULT_SENDER_PROFILE),
          ...(newSettings.senderProfile || {}),
        }),
        clients:
          newSettings.clients !== undefined
            ? newSettings.clients
            : prev.clients || [],
        defaultClientId:
          newSettings.defaultClientId !== undefined
            ? newSettings.defaultClientId
            : prev.defaultClientId || "",
        invoiceNumbering: normalizeInvoiceNumbering({
          ...(prev.invoiceNumbering || DEFAULT_INVOICE_NUMBERING),
          ...(newSettings.invoiceNumbering || {}),
          sequenceCounters: {
            ...(prev.invoiceNumbering?.sequenceCounters || {}),
            ...(newSettings.invoiceNumbering?.sequenceCounters || {}),
          },
        }),
        invoiceDefaults: normalizeInvoiceDefaults({
          ...(prev.invoiceDefaults || DEFAULT_INVOICE_DEFAULTS),
          ...(newSettings.invoiceDefaults || {}),
        }),
        exportOptions: normalizeExportOptions({
          ...prev.exportOptions,
          ...(newSettings.exportOptions || {}),
        }),
      };
      settingsRef.current = updated;
      setSettings(updated);

      if (appChanged) {
        await backendService.saveSettings(extractAppPrefs(updated));
      }
      if (workspaceChanged) {
        await backendService.saveWorkspacePrefs(
          updated.storagePath,
          extractWorkspacePrefs(updated)
        );
      }

      if (!silent) {
        showToast("Settings saved.");
      }
    },
    [showToast, applyWorkspaceBundle]
  );

  const setThemeMode = useCallback(
    (nextTheme: ThemeMode) => {
      setThemeState(nextTheme);
      saveUiPrefs({ theme: nextTheme });
      updateSettings({ theme: nextTheme }, true);
    },
    [updateSettings]
  );

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setThemeMode(next);
    showToast(
      next === "dark" ? "Switched to Orven Obsidian (Dark)" : "Switched to Alabaster (Light)"
    );
  }, [theme, setThemeMode, showToast]);

  const setDensityMode = useCallback(
    (nextDensity: DensityMode) => {
      setDensityState(nextDensity);
      saveUiPrefs({ density: nextDensity });
      updateSettings({ density: nextDensity }, true);
    },
    [updateSettings]
  );

  const toggleDensity = useCallback(() => {
    const next: DensityMode =
      density === "comfortable" ? "compact" : "comfortable";
    setDensityMode(next);
    showToast(
      next === "compact"
        ? "Switched to Compact high-density layout"
        : "Switched to Comfortable spacious layout"
    );
  }, [density, setDensityMode, showToast]);

  const setUiScaleValue = useCallback(
    (nextScale: number, silent = false) => {
      const clamped = clampUiScale(nextScale);
      uiScaleRef.current = clamped;
      setUiScale(clamped);
      saveUiPrefs({ uiScale: clamped });
      updateSettings({ uiScale: clamped }, true);
      if (!silent) {
        showToast(`UI Zoom: ${clamped}%`);
      }
    },
    [updateSettings, showToast]
  );

  const zoomIn = useCallback(() => {
    const current = uiScaleRef.current;
    if (current >= UI_ZOOM_MAX) {
      showToast(`Maximum UI Zoom (${UI_ZOOM_MAX}%)`);
      return;
    }
    setUiScaleValue(current + UI_ZOOM_STEP);
  }, [setUiScaleValue, showToast]);

  const zoomOut = useCallback(() => {
    const current = uiScaleRef.current;
    if (current <= UI_ZOOM_MIN) {
      showToast(`Minimum UI Zoom (${UI_ZOOM_MIN}%)`);
      return;
    }
    setUiScaleValue(current - UI_ZOOM_STEP);
  }, [setUiScaleValue, showToast]);

  const resetZoom = useCallback(() => {
    setUiScaleValue(UI_ZOOM_DEFAULT, true);
    showToast(`UI Zoom reset to ${UI_ZOOM_DEFAULT}%`);
  }, [setUiScaleValue, showToast]);

  const cycleUiScale = useCallback(() => {
    const scales = [90, 100, 105, 110, 115, 125];
    const idx = scales.indexOf(uiScaleRef.current);
    const nextScale = scales[(idx + 1) % scales.length];
    setUiScaleValue(nextScale);
  }, [setUiScaleValue]);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      saveUiPrefs({ sidebarCollapsed: next });
      return next;
    });
  }, []);

  const buildNextInvoiceNumber = useCallback(
    (billingDateYmd: string, clientCode?: string) => {
      const cfg = normalizeInvoiceNumbering(settingsRef.current.invoiceNumbering);
      const { nextSeq } = computeNextSequenceNumber(billingDateYmd, history, cfg);
      return formatInvoiceNumberFromPattern({
        pattern: cfg.pattern,
        prefix: cfg.prefix,
        billingDateYmd,
        sequence: nextSeq,
        clientCode,
      });
    },
    [history]
  );

  const previewNextInvoiceNumber = useCallback(
    (billingDateYmd: string, clientCode?: string) =>
      buildNextInvoiceNumber(billingDateYmd, clientCode),
    [buildNextInvoiceNumber]
  );

  const previewLinkedTitle = useCallback(
    (params: {
      invoiceNumber: string;
      billingDateYmd: string;
      billingCycle?: BillingCycle;
      periodStart?: string;
      periodEnd?: string;
      clientName?: string;
    }) => {
      const cfg = normalizeInvoiceNumbering(settingsRef.current.invoiceNumbering);
      return formatLinkedInvoiceTitle({
        titlePattern: cfg.titlePattern,
        ...params,
      });
    },
    []
  );

  const saveClient = useCallback(
    async (client: Client, makeDefault = false): Promise<Client> => {
      const trimmed: Client = {
        ...client,
        id: client.id || crypto.randomUUID(),
        name: client.name.trim(),
        code: client.code?.trim()
          ? client.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8)
          : undefined,
        contactName: client.contactName?.trim() || undefined,
        email: client.email?.trim() || undefined,
        phone: client.phone?.trim() || undefined,
        address: client.address?.trim() || undefined,
        taxId: client.taxId?.trim() || undefined,
        defaultCurrencySymbol: client.defaultCurrencySymbol?.trim() || undefined,
        notes: client.notes?.trim() || undefined,
      };
      const existing = settingsRef.current.clients || [];
      const idx = existing.findIndex((c) => c.id === trimmed.id);
      const nextClients =
        idx >= 0
          ? existing.map((c) => (c.id === trimmed.id ? trimmed : c))
          : [...existing, trimmed];

      const nextDefaultId = makeDefault
        ? trimmed.id
        : settingsRef.current.defaultClientId || "";

      await updateSettings(
        {
          clients: nextClients,
          defaultClientId: nextDefaultId,
        },
        true
      );
      showToast(idx >= 0 ? `Updated client "${trimmed.name}".` : `Added client "${trimmed.name}".`);
      return trimmed;
    },
    [updateSettings, showToast]
  );

  const deleteClient = useCallback(
    async (clientId: string) => {
      const existing = settingsRef.current.clients || [];
      const target = existing.find((c) => c.id === clientId);
      const nextClients = existing.filter((c) => c.id !== clientId);
      const nextDefaultId =
        settingsRef.current.defaultClientId === clientId
          ? ""
          : settingsRef.current.defaultClientId || "";
      await updateSettings(
        {
          clients: nextClients,
          defaultClientId: nextDefaultId,
        },
        true
      );
      if (target) {
        showToast(`Removed client "${target.name}".`);
      }
    },
    [updateSettings, showToast]
  );

  const setDefaultClient = useCallback(
    async (clientId?: string) => {
      const nextId = clientId || "";
      await updateSettings({ defaultClientId: nextId }, true);
      if (nextId) {
        const found = (settingsRef.current.clients || []).find(
          (c) => c.id === nextId
        );
        showToast(
          found
            ? `Set "${found.name}" as default client.`
            : "Updated default client."
        );
      } else {
        showToast("Cleared default client.");
      }
    },
    [updateSettings, showToast]
  );

  const saveTaskTemplate = useCallback(
    async (
      template: TaskTemplate,
      previousKey?: string
    ): Promise<TaskTemplate> => {
      const normalized: TaskTemplate = {
        id: template.id || crypto.randomUUID(),
        name: template.name.trim(),
        description: template.description || "",
        costs: (template.costs || []).map((c) => ({
          id: c.id || crypto.randomUUID(),
          label: c.label || "",
          unitCost: Number(c.unitCost) || 0,
          quantity: Number(c.quantity) || 0,
          ...(c.unit ? { unit: c.unit } : {}),
        })),
        assets: (template.assets || []).map((a) => ({
          id: a.id || crypto.randomUUID(),
          name: a.name || "",
          url: a.url || "",
        })),
      };

      const existing = settingsRef.current.taskTemplates || [];
      const matchKey = previousKey || normalized.id;
      const idx = existing.findIndex(
        (t) =>
          (t.id && t.id === matchKey) ||
          (!t.id && t.name === matchKey) ||
          (previousKey === undefined &&
            t.name.trim().toLowerCase() === normalized.name.toLowerCase())
      );

      const nextTemplates =
        idx >= 0
          ? existing.map((t, i) => (i === idx ? normalized : t))
          : [...existing, normalized];

      await updateSettings({ taskTemplates: nextTemplates }, true);
      showToast(
        idx >= 0
          ? `Updated template "${normalized.name}".`
          : `Saved template "${normalized.name}".`
      );
      return normalized;
    },
    [updateSettings, showToast]
  );

  const deleteTaskTemplate = useCallback(
    async (key: string) => {
      const existing = settingsRef.current.taskTemplates || [];
      const target = existing.find((t) => (t.id || t.name) === key);
      const nextTemplates = existing.filter((t) => (t.id || t.name) !== key);
      await updateSettings({ taskTemplates: nextTemplates }, true);
      if (target) {
        showToast(`Removed template "${target.name}".`);
      }
    },
    [updateSettings, showToast]
  );

  const duplicateTaskTemplate = useCallback(
    async (template: TaskTemplate): Promise<TaskTemplate> => {
      const existingNames = new Set(
        (settingsRef.current.taskTemplates || []).map((t) =>
          t.name.trim().toLowerCase()
        )
      );
      let candidateName = `${template.name.trim()} (Copy)`;
      let counter = 2;
      while (existingNames.has(candidateName.toLowerCase())) {
        candidateName = `${template.name.trim()} (Copy ${counter})`;
        counter += 1;
      }

      const cloned: TaskTemplate = {
        id: crypto.randomUUID(),
        name: candidateName,
        description: template.description || "",
        costs: (template.costs || []).map((c) => ({
          ...c,
          id: crypto.randomUUID(),
        })),
        assets: (template.assets || []).map((a) => ({
          ...a,
          id: crypto.randomUUID(),
        })),
      };

      const existing = settingsRef.current.taskTemplates || [];
      await updateSettings({ taskTemplates: [...existing, cloned] }, true);
      showToast(`Duplicated template as "${cloned.name}".`);
      return cloned;
    },
    [updateSettings, showToast]
  );

  const closeNewBillModal = useCallback(() => {
    setNewBillModalOpen(false);
  }, []);

  const createNewBillWithOptions = useCallback(
    (options: NewBillOptions) => {
      const billingDateYmd = extractYmd(options.billingDate);
      const normalizedRange =
        options.billingCycle === "daily"
          ? { periodStart: billingDateYmd, periodEnd: billingDateYmd }
          : normalizeDateRange(options.periodStart, options.periodEnd);

      const curSettings = settingsRef.current;
      const numCfg = normalizeInvoiceNumbering(curSettings.invoiceNumbering);
      const defaults = normalizeInvoiceDefaults(curSettings.invoiceDefaults);

      const matchedClient = options.clientId
        ? (curSettings.clients || []).find((c) => c.id === options.clientId)
        : undefined;
      const clientCode = options.client
        ? deriveClientCode(options.client.name, options.client.code)
        : matchedClient
        ? deriveClientCode(matchedClient.name, matchedClient.code)
        : undefined;

      const localDateEquivalent = ymdToNoonIso(billingDateYmd);
      const invoiceNumber = buildNextInvoiceNumber(billingDateYmd, clientCode);

      const termDays =
        matchedClient?.defaultPaymentTermsDays !== undefined
          ? matchedClient.defaultPaymentTermsDays
          : defaults.paymentTermsDays;
      const dueDate =
        options.dueDate || computeDueDateYmd(billingDateYmd, termDays);

      const baseTitle = formatLinkedInvoiceTitle({
        titlePattern: numCfg.titlePattern,
        invoiceNumber,
        billingDateYmd,
        billingCycle: options.billingCycle,
        periodStart: normalizedRange.periodStart,
        periodEnd: normalizedRange.periodEnd,
        clientName: options.client?.name,
      });

      const resolvedCurrency =
        options.currencySymbol?.trim() ||
        matchedClient?.defaultCurrencySymbol?.trim() ||
        undefined;

      const combinedNotes = [matchedClient?.notes?.trim(), defaults.footerNotes?.trim()]
        .filter(Boolean)
        .join("\n\n");

      const newBill: Bill = {
        id: crypto.randomUUID(),
        invoiceNumber,
        date: localDateEquivalent,
        dueDate,
        billingCycle: options.billingCycle,
        periodStart: normalizedRange.periodStart,
        periodEnd: normalizedRange.periodEnd,
        title: baseTitle,
        titleCustomized: false,
        status: "draft",
        ...(options.poNumber?.trim() ? { poNumber: options.poNumber.trim() } : {}),
        ...(options.clientId ? { clientId: options.clientId } : {}),
        ...(options.client ? { client: options.client } : {}),
        ...(resolvedCurrency ? { currencySymbol: resolvedCurrency } : {}),
        discountType: "percent",
        discountValue: 0,
        taxLabel: defaults.taxLabel,
        taxRate: defaults.taxRate,
        ...(defaults.paymentInstructions.trim()
          ? { paymentInstructions: defaults.paymentInstructions }
          : {}),
        ...(combinedNotes ? { notes: combinedNotes } : {}),
        tasks: [],
      };

      setNewBillModalOpen(false);
      _setCurrentBill(newBill);
      savedSnapshot.current = JSON.stringify(newBill);
      setHasUnsavedChanges(false);
      setActiveView("editor");
    },
    [buildNextInvoiceNumber]
  );

  const executeNavigation = useCallback(
    (target: NavigationTarget) => {
      setPendingNavigation(null);
      setHasUnsavedChanges(false);

      if (target === "app-close") {
        backendService.forceCloseWindow();
        return;
      }
      if (target === "new-bill") {
        setNewBillModalOpen(true);
        return;
      }
      if (typeof target === "object") {
        setCurrentBill(target.bill);
        setActiveView("editor");
        return;
      }
      setActiveView(target);
    },
    [setCurrentBill]
  );

  const requestNavigation = useCallback(
    (target: NavigationTarget) => {
      if (
        hasUnsavedChanges &&
        (activeView === "editor" || target === "app-close")
      ) {
        setPendingNavigation(target);
      } else {
        executeNavigation(target);
      }
    },
    [hasUnsavedChanges, activeView, executeNavigation]
  );

  const createNewBill = useCallback(() => {
    requestNavigation("new-bill");
  }, [requestNavigation]);

  const confirmNavigation = useCallback(() => {
    if (pendingNavigation) {
      if (savedSnapshot.current) {
        try {
          _setCurrentBill(JSON.parse(savedSnapshot.current));
        } catch {
          _setCurrentBill(null);
        }
      } else {
        _setCurrentBill(null);
      }
      executeNavigation(pendingNavigation);
    }
  }, [pendingNavigation, executeNavigation]);

  const cancelNavigation = useCallback(() => {
    setPendingNavigation(null);
  }, []);

  const saveCurrentBill = useCallback(async () => {
    if (!currentBill) return;
    await backendService.saveBill(settings.storagePath, currentBill);

    // Update high-water sequence counter so deleting/archiving bills never reuses invoice numbers
    if (currentBill.invoiceNumber) {
      const numCfg = normalizeInvoiceNumbering(
        settingsRef.current.invoiceNumbering
      );
      const seq = extractTrailingSequence(currentBill.invoiceNumber);
      if (seq !== null) {
        const scopeKey = getSequenceScopeKey(
          extractYmd(currentBill.date),
          numCfg.resetPolicy
        );
        const prevMax = Number(numCfg.sequenceCounters?.[scopeKey]) || 0;
        if (seq > prevMax) {
          await updateSettings(
            {
              invoiceNumbering: {
                ...numCfg,
                sequenceCounters: {
                  ...(numCfg.sequenceCounters || {}),
                  [scopeKey]: seq,
                },
              },
            },
            true
          );
        }
      }
    }

    setHistory((prev) => {
      const existing = prev.findIndex((b) => b.id === currentBill.id);
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = currentBill;
        return next;
      }
      return [currentBill, ...prev];
    });

    savedSnapshot.current = JSON.stringify(currentBill);
    setHasUnsavedChanges(false);
    showToast(`Saved "${currentBill.title}"`);
  }, [currentBill, settings.storagePath, showToast, updateSettings]);

  const duplicateBill = useCallback(
    (source: Bill) => {
      const billingDateYmd = extractYmd(source.date);
      const clientCode = source.client
        ? deriveClientCode(source.client.name, source.client.code)
        : undefined;
      const nextInv = buildNextInvoiceNumber(billingDateYmd, clientCode);
      const numCfg = normalizeInvoiceNumbering(
        settingsRef.current.invoiceNumbering
      );
      const nextTitle = source.titleCustomized
        ? `${source.title} (Copy)`
        : formatLinkedInvoiceTitle({
            titlePattern: numCfg.titlePattern,
            invoiceNumber: nextInv,
            billingDateYmd,
            billingCycle: source.billingCycle,
            periodStart: source.periodStart,
            periodEnd: source.periodEnd,
            clientName: source.client?.name,
          });
      const cloned: Bill = {
        ...JSON.parse(JSON.stringify(source)),
        id: crypto.randomUUID(),
        invoiceNumber: nextInv,
        status: "draft",
        paidAt: undefined,
        title: nextTitle,
      };
      _setCurrentBill(cloned);
      savedSnapshot.current = "";
      setHasUnsavedChanges(true);
      setActiveView("editor");
      showToast(`Duplicated "${source.title}". Remember to Save.`);
    },
    [buildNextInvoiceNumber, showToast]
  );

  const deleteBill = useCallback(
    async (id: string) => {
      const target = history.find((b) => b.id === id) || null;
      const isCurrentUnsaved = !target && currentBill?.id === id;
      const success = target
        ? await backendService.deleteBill(settings.storagePath, id)
        : false;
      if (success || target || isCurrentUnsaved) {
        setHistory((prev) => prev.filter((b) => b.id !== id));
        if (currentBill?.id === id) {
          setCurrentBill(null);
          setActiveView("dashboard");
        }
        if (target) {
          const nextKey = toastKeyRef.current + 1;
          toastKeyRef.current = nextKey;
          setToastMessage(null);
          setToastFilePath(null);
          setToastAction(null);
          setDeletedUndoBill(target);
          scheduleToastDismiss(6000, nextKey);
        } else {
          showToast(isCurrentUnsaved ? "Draft bill discarded." : "Bill deleted.");
        }
      } else {
        showToast("Failed to delete bill.");
      }
    },
    [
      history,
      settings.storagePath,
      currentBill?.id,
      setCurrentBill,
      showToast,
      scheduleToastDismiss,
    ]
  );

  const undoDeleteBill = useCallback(async () => {
    if (!deletedUndoBill) return;
    const billToRestore = deletedUndoBill;
    setDeletedUndoBill(null);
    await backendService.saveBill(settings.storagePath, billToRestore);
    setHistory((prev) =>
      [billToRestore, ...prev.filter((b) => b.id !== billToRestore.id)].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      )
    );
    showToast(`Restored "${billToRestore.title}"`);
  }, [deletedUndoBill, settings.storagePath, showToast]);

  return (
    <AppContext.Provider
      value={{
        currentBill,
        settings,
        defaultStoragePath,
        dbPath,
        dbSizeBytes,
        history,
        exportJsonBackup,
        importJsonBackup,
        revealDatabaseFile,
        activeView,
        settingsSection,
        setSettingsSection,
        hasUnsavedChanges,
        pendingNavigation,
        theme,
        density,
        uiScale,
        sidebarCollapsed,
        toastMessage,
        toastFilePath,
        toastAction,
        deletedUndoBill,
        showToast,
        dismissToast,
        pauseToastTimer,
        resumeToastTimer,
        setThemeMode,
        toggleTheme,
        setDensityMode,
        toggleDensity,
        setUiScaleValue,
        zoomIn,
        zoomOut,
        resetZoom,
        cycleUiScale,
        toggleSidebar,
        requestNavigation,
        confirmNavigation,
        cancelNavigation,
        setActiveView,
        setCurrentBill,
        updateSettings,
        refreshHistory,
        saveCurrentBill,
        newBillModalOpen,
        closeNewBillModal,
        createNewBill,
        createNewBillWithOptions,
        previewNextInvoiceNumber,
        previewLinkedTitle,
        saveClient,
        deleteClient,
        setDefaultClient,
        saveTaskTemplate,
        deleteTaskTemplate,
        duplicateTaskTemplate,
        duplicateBill,
        deleteBill,
        undoDeleteBill,
        appVersion: APP_VERSION,
        updateStatus,
        updateInfo,
        updateError,
        lastCheckedAt,
        downloadProgress,
        downloadedPath,
        downloadedAssetName,
        checkForUpdates,
        downloadUpdate,
        installDownloadedUpdate,
        revealDownloadedUpdate,
      }}
    >
      <SetDirtyContext.Provider value={setCurrentBillDirty}>
        {children}
      </SetDirtyContext.Provider>
    </AppContext.Provider>
  );
};

export const SetDirtyContext = createContext<
  ((bill: Bill | null) => void) | undefined
>(undefined);

export const useSetCurrentBillDirty = () => {
  const ctx = useContext(SetDirtyContext);
  if (!ctx)
    throw new Error("useSetCurrentBillDirty must be used within AppProvider");
  return ctx;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
};

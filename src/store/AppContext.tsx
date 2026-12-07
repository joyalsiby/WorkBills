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
  DensityMode,
  ReleaseAsset,
  Settings,
  ThemeMode,
  UpdateDownloadProgress,
  UpdateInfo,
  UpdateStatus,
} from "../types";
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
  | "new-bill"
  | { type: "bill"; bill: Bill }
  | "app-close";

interface AppContextType {
  currentBill: Bill | null;
  settings: Settings;
  defaultStoragePath: string;
  history: Bill[];
  activeView: ActiveView;
  hasUnsavedChanges: boolean;
  pendingNavigation: NavigationTarget | null;
  theme: ThemeMode;
  density: DensityMode;
  uiScale: number;
  sidebarCollapsed: boolean;
  toastMessage: string | null;
  deletedUndoBill: Bill | null;
  showToast: (msg: string) => void;
  dismissToast: () => void;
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
  createNewBill: () => void;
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

const defaultSettings: Settings = {
  currencySymbol: "$",
  storagePath: "",
  logoPath: "",
  theme: "dark",
  density: "comfortable",
  autoCheckUpdates: true,
  exportOptions: {
    showTaskLinks: true,
    showCostBreakdown: true,
    themeStyle: "modern",
  },
  taskTemplates: [],
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initialPrefs = loadUiPrefs();
  const [currentBill, _setCurrentBill] = useState<Bill | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>("dashboard");
  const [settings, setSettings] = useState<Settings>({
    ...defaultSettings,
    theme: initialPrefs.theme,
    density: initialPrefs.density,
  });
  const [defaultStoragePath, setDefaultStoragePath] = useState<string>("");
  const [history, setHistory] = useState<Bill[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingNavigation, setPendingNavigation] =
    useState<NavigationTarget | null>(null);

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
  const settingsRef = useRef<Settings>(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const showToast = useCallback((msg: string) => {
    setDeletedUndoBill(null);
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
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

  const refreshHistory = useCallback(
    async (overridePath?: string) => {
      const targetPath =
        overridePath !== undefined ? overridePath : settings.storagePath;
      const savedHistory = await backendService.getHistory(targetPath);
      setHistory(savedHistory || []);
    },
    [settings.storagePath]
  );

  const checkForUpdates = useCallback(
    async (manual = true) => {
      if (
        updateStatusRef.current === "checking" ||
        updateStatusRef.current === "downloading"
      ) {
        return;
      }
      setUpdateStatus("checking");
      setUpdateError(null);
      try {
        const info = await fetchLatestRelease(APP_VERSION);
        const nowIso = new Date().toISOString();
        setLastCheckedAt(nowIso);
        try {
          localStorage.setItem(UPDATE_LAST_CHECKED_KEY, nowIso);
        } catch {
          // ignore
        }
        setUpdateInfo(info);
        if (info.hasUpdate) {
          setUpdateStatus((prev) =>
            prev === "downloaded" ? "downloaded" : "available"
          );
          if (manual) {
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
        } else {
          setUpdateStatus("idle");
        }
      }
    },
    [showToast]
  );

  const downloadUpdate = useCallback(
    async (asset?: ReleaseAsset) => {
      const target = asset || updateInfo?.recommendedAsset || null;
      if (!target) {
        await backendService.openExternalUrl(
          updateInfo?.releaseUrl || RELEASES_PAGE_URL
        );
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
          (progress) => setDownloadProgress(progress)
        );
        if (res.mode === "native") {
          setDownloadedPath(res.path);
          setUpdateStatus("downloaded");
          showToast(`Downloaded ${target.name}`);
        } else {
          setUpdateStatus("available");
          setDownloadProgress(null);
          showToast(`Started browser download for ${target.name}`);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to download update.";
        setUpdateError(msg);
        setUpdateStatus("available");
        setDownloadProgress(null);
        showToast(msg);
      }
    },
    [updateInfo, showToast]
  );

  const installDownloadedUpdate = useCallback(async () => {
    if (!downloadedPath) return;
    if (hasUnsavedChanges) {
      showToast("Save or discard your active bill before running the installer.");
      return;
    }
    try {
      await backendService.launchDownloadedUpdate(downloadedPath);
      showToast("Launching WorkBills installer...");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to launch installer.";
      setUpdateError(msg);
      showToast(msg);
    }
  }, [downloadedPath, hasUnsavedChanges, showToast]);

  const revealDownloadedUpdate = useCallback(async () => {
    if (!downloadedPath) return;
    try {
      await backendService.revealInFolder(downloadedPath);
    } catch {
      showToast("Could not open Downloads folder.");
    }
  }, [downloadedPath, showToast]);

  // Load settings & history on mount
  useEffect(() => {
    let autoCheckTimer: number | undefined;
    const loadAppData = async () => {
      const [defPath, savedSettings] = await Promise.all([
        backendService.getDefaultStoragePath(),
        backendService.getSettings(),
      ]);
      setDefaultStoragePath(defPath);

      const prefs = loadUiPrefs();
      let loadedSettings: Settings = {
        ...defaultSettings,
        theme: prefs.theme,
        density: prefs.density,
      };

      if (savedSettings) {
        loadedSettings = {
          ...loadedSettings,
          ...savedSettings,
          exportOptions: {
            ...defaultSettings.exportOptions,
            ...(savedSettings.exportOptions || {}),
          },
          taskTemplates: savedSettings.taskTemplates || [],
        };
        setSettings(loadedSettings);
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

      const savedHistory = await backendService.getHistory(
        loadedSettings.storagePath
      );
      setHistory(savedHistory || []);

      if (loadedSettings.autoCheckUpdates !== false) {
        autoCheckTimer = window.setTimeout(() => {
          checkForUpdates(false);
        }, 2500);
      }
    };
    loadAppData();
    return () => {
      if (autoCheckTimer !== undefined) {
        window.clearTimeout(autoCheckTimer);
      }
    };
  }, [checkForUpdates]);

  const updateSettings = useCallback(
    async (newSettings: Partial<Settings>, silent = false) => {
      const prev = settingsRef.current;
      const updated: Settings = {
        ...prev,
        ...newSettings,
        exportOptions: {
          ...prev.exportOptions,
          ...(newSettings.exportOptions || {}),
        },
      };
      settingsRef.current = updated;
      setSettings(updated);
      await backendService.saveSettings(updated);
      if (newSettings.storagePath !== undefined) {
        const refreshed = await backendService.getHistory(updated.storagePath);
        setHistory(refreshed || []);
      }
      if (!silent) {
        showToast("Settings saved.");
      }
    },
    [showToast]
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
    (year: number) => {
      const billsThisYear = history.filter(
        (b) => new Date(b.date).getFullYear() === year
      );
      let maxSeq = 0;
      billsThisYear.forEach((b) => {
        if (b.invoiceNumber) {
          const parts = b.invoiceNumber.split("-");
          if (parts.length === 3) {
            const seq = parseInt(parts[2], 10);
            if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
          }
        }
      });
      return `INV-${year}-${String(maxSeq + 1).padStart(4, "0")}`;
    },
    [history]
  );

  const createNewBillImmediate = useCallback(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
    const nextSunday = new Date(today);
    nextSunday.setDate(today.getDate() + daysUntilSunday);

    const dateFormatter = new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    const yyyy = nextSunday.getFullYear();
    const mm = String(nextSunday.getMonth() + 1).padStart(2, "0");
    const dd = String(nextSunday.getDate()).padStart(2, "0");
    const localDateEquivalent = `${yyyy}-${mm}-${dd}T12:00:00.000Z`;
    const titleString = `Work Bill - ${dateFormatter.format(nextSunday)}`;
    const invoiceNumber = buildNextInvoiceNumber(yyyy);

    let copyIndex = 1;
    let finalTitle = titleString;
    while (history.some((b) => b.title === finalTitle)) {
      finalTitle = `${titleString} (${copyIndex})`;
      copyIndex++;
    }

    const newBill: Bill = {
      id: crypto.randomUUID(),
      invoiceNumber,
      date: localDateEquivalent,
      title: finalTitle,
      tasks: [],
    };

    _setCurrentBill(newBill);
    savedSnapshot.current = JSON.stringify(newBill);
    setHasUnsavedChanges(false);
    setActiveView("editor");
  }, [history, buildNextInvoiceNumber]);

  const executeNavigation = useCallback(
    (target: NavigationTarget) => {
      setPendingNavigation(null);
      setHasUnsavedChanges(false);

      if (target === "app-close") {
        backendService.forceCloseWindow();
        return;
      }
      if (target === "new-bill") {
        createNewBillImmediate();
        return;
      }
      if (typeof target === "object") {
        setCurrentBill(target.bill);
        setActiveView("editor");
        return;
      }
      setActiveView(target);
    },
    [setCurrentBill, createNewBillImmediate]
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
  }, [currentBill, settings.storagePath, showToast]);

  const duplicateBill = useCallback(
    (source: Bill) => {
      const nowYear = new Date().getFullYear();
      const cloned: Bill = {
        ...JSON.parse(JSON.stringify(source)),
        id: crypto.randomUUID(),
        invoiceNumber: buildNextInvoiceNumber(nowYear),
        title: `${source.title} (Copy)`,
      };
      _setCurrentBill(cloned);
      savedSnapshot.current = "";
      setHasUnsavedChanges(true);
      setActiveView("editor");
      showToast(`Duplicated "${source.title}" — remember to Save.`);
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
          setToastMessage(null);
          setDeletedUndoBill(target);
          if (toastTimerRef.current !== null) {
            window.clearTimeout(toastTimerRef.current);
          }
          toastTimerRef.current = window.setTimeout(() => {
            setDeletedUndoBill((prev) => (prev?.id === id ? null : prev));
          }, 6000);
        } else {
          showToast(isCurrentUnsaved ? "Draft bill discarded." : "Bill deleted.");
        }
      } else {
        showToast("Failed to delete bill.");
      }
    },
    [history, settings.storagePath, currentBill?.id, setCurrentBill, showToast]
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
        history,
        activeView,
        hasUnsavedChanges,
        pendingNavigation,
        theme,
        density,
        uiScale,
        sidebarCollapsed,
        toastMessage,
        deletedUndoBill,
        showToast,
        dismissToast,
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
        createNewBill,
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

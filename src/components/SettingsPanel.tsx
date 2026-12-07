import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  ImageIcon,
  Info,
  Keyboard,
  Layout,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  UI_ZOOM_DEFAULT,
  UI_ZOOM_MAX,
  UI_ZOOM_MIN,
  useAppContext,
} from "../store/AppContext";
import { DensityMode, ExportThemeStyle, ThemeMode } from "../types";
import { backendService } from "../services/backend";
import {
  RELEASES_PAGE_URL,
  extractReleaseHighlights,
  formatBytes,
  getAssetDisplayLabel,
} from "../utils/updater";
import {
  ActionButton,
  IconActionButton,
  OrvenInput,
  OrvenSelect,
  OrvenSubpanel,
  OrvenSwitch,
  SectionHeader,
  SegmentedMeter,
  StatusPill,
  SurfaceCard,
} from "./ui/OrvenUI";

const CURRENCY_OPTIONS = [
  { value: "$", label: "$ — US Dollar (USD)" },
  { value: "₹", label: "₹ — Indian Rupee (INR)" },
  { value: "€", label: "€ — Euro (EUR)" },
  { value: "£", label: "£ — British Pound (GBP)" },
  { value: "¥", label: "¥ — Japanese Yen (JPY)" },
  { value: "A$", label: "A$ — Australian Dollar" },
  { value: "C$", label: "C$ — Canadian Dollar" },
];

const EXPORT_THEME_OPTIONS: { value: ExportThemeStyle; label: string }[] = [
  { value: "modern", label: "Modern (Clean Cards)" },
  { value: "minimalist", label: "Minimalist (Editorial)" },
  { value: "corporate", label: "Corporate (Classic Serif)" },
];

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: "dark", label: "Orven Obsidian (Dark)" },
  { value: "light", label: "Alabaster (Light)" },
  { value: "system", label: "System Default" },
];

const DENSITY_OPTIONS: { value: DensityMode; label: string }[] = [
  { value: "comfortable", label: "Comfortable (Spacious)" },
  { value: "compact", label: "Compact (High-Density)" },
];

const ZOOM_PRESET_VALUES = [75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 135, 150];

const KEYBOARD_SHORTCUTS: { label: string; keys: string }[] = [
  { label: "Zoom In", keys: "Ctrl + +" },
  { label: "Zoom Out", keys: "Ctrl + -" },
  { label: "Reset UI Zoom (100%)", keys: "Ctrl + 0" },
  { label: "Mouse Wheel Zoom", keys: "Ctrl + Scroll" },
  { label: "Command Palette", keys: "Ctrl + K" },
  { label: "Save Active Bill", keys: "Ctrl + S" },
  { label: "Toggle Sidebar", keys: "Ctrl + B" },
  { label: "Toggle Row Density", keys: "Ctrl + Shift + D" },
];

export const SettingsPanel: React.FC = () => {
  const {
    settings,
    defaultStoragePath,
    theme,
    density,
    uiScale,
    setThemeMode,
    setDensityMode,
    setUiScaleValue,
    zoomIn,
    zoomOut,
    resetZoom,
    updateSettings,
    showToast,
    appVersion,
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
  } = useAppContext();

  const [folderInput, setFolderInput] = useState(settings.storagePath || "");
  const [pickingFolder, setPickingFolder] = useState(false);
  const [pickingLogo, setPickingLogo] = useState(false);
  const [logoPreviewUri, setLogoPreviewUri] = useState<string | null>(null);
  const [selectedAssetName, setSelectedAssetName] = useState<string>("");

  useEffect(() => {
    if (updateInfo?.recommendedAsset) {
      setSelectedAssetName(updateInfo.recommendedAsset.name);
    } else if (updateInfo?.assets?.[0]) {
      setSelectedAssetName(updateInfo.assets[0].name);
    }
  }, [updateInfo]);

  const selectedAsset = useMemo(() => {
    if (!updateInfo?.assets?.length) return null;
    return (
      updateInfo.assets.find((a) => a.name === selectedAssetName) ||
      updateInfo.recommendedAsset ||
      updateInfo.assets[0]
    );
  }, [updateInfo, selectedAssetName]);

  const releaseHighlights = useMemo(
    () => extractReleaseHighlights(updateInfo?.releaseNotes || "", 5),
    [updateInfo?.releaseNotes]
  );

  const formattedLastChecked = useMemo(() => {
    if (!lastCheckedAt) return "Not checked yet";
    const dt = new Date(lastCheckedAt);
    if (Number.isNaN(dt.getTime())) return "Not checked yet";
    return dt.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }, [lastCheckedAt]);

  const formattedPublishedAt = useMemo(() => {
    if (!updateInfo?.publishedAt) return "";
    const dt = new Date(updateInfo.publishedAt);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [updateInfo?.publishedAt]);

  useEffect(() => {
    setFolderInput(settings.storagePath || "");
  }, [settings.storagePath]);

  useEffect(() => {
    let active = true;
    if (!settings.logoPath) {
      setLogoPreviewUri(null);
      return;
    }
    backendService.readLogoDataUri(settings.logoPath).then((uri) => {
      if (active) setLogoPreviewUri(uri);
    });
    return () => {
      active = false;
    };
  }, [settings.logoPath]);

  const isFolderDirty = folderInput.trim() !== (settings.storagePath || "").trim();

  const handleBrowseFolder = async () => {
    setPickingFolder(true);
    try {
      const picked = await backendService.selectFolder(
        folderInput.trim() || settings.storagePath || defaultStoragePath
      );
      if (picked) {
        setFolderInput(picked);
        await updateSettings({ storagePath: picked });
      }
    } finally {
      setPickingFolder(false);
    }
  };

  const handleApplyFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({ storagePath: folderInput.trim() });
  };

  const handleBrowseLogo = async () => {
    setPickingLogo(true);
    try {
      const picked = await backendService.selectLogo();
      if (picked) {
        await updateSettings({ logoPath: picked });
      }
    } finally {
      setPickingLogo(false);
    }
  };

  const getFileName = (pathStr?: string) => {
    if (!pathStr) return "";
    const parts = pathStr.split(/[/\\]/).filter(Boolean);
    return parts[parts.length - 1] || pathStr;
  };

  const templates = settings.taskTemplates || [];
  const hasCustomCurrency = !CURRENCY_OPTIONS.some(
    (c) => c.value === settings.currencySymbol
  );
  const zoomOptions = (
    ZOOM_PRESET_VALUES.includes(uiScale)
      ? ZOOM_PRESET_VALUES
      : [...ZOOM_PRESET_VALUES, uiScale].sort((a, b) => a - b)
  ).map((pct) => ({
    value: String(pct),
    label: pct === UI_ZOOM_DEFAULT ? `${pct}% (Standard)` : `${pct}%`,
  }));

  return (
    <div className="fl-stack">
      {/* 1. Storage Folder */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<HardDrive className="w-4 h-4" />}
          title="Storage Folder"
          description="Directory where your bill JSON files are stored and loaded."
        />

        <form
          onSubmit={handleApplyFolder}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <OrvenInput
            value={folderInput}
            onChange={(e) =>
              setFolderInput(e.target.value.replace(/^["']+|["']+$/g, ""))
            }
            onClear={() => setFolderInput("")}
            placeholder={defaultStoragePath || "Default App Data Folder"}
            className="font-mono"
            containerClassName="flex-1 min-w-0"
          />
          <ActionButton
            variant="glass"
            size="lg"
            onClick={handleBrowseFolder}
            disabled={pickingFolder}
          >
            <FolderOpen className="w-4 h-4" />
            <span>{pickingFolder ? "Choosing..." : "Browse"}</span>
          </ActionButton>
          <ActionButton
            type="submit"
            variant={isFolderDirty ? "pearl" : "glass"}
            size="lg"
            disabled={!isFolderDirty}
          >
            Apply
          </ActionButton>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
          <span className="break-all">
            Active folder:{" "}
            <span className="font-mono text-slate-700 dark:text-zinc-300">
              {settings.storagePath || defaultStoragePath || "Default App Data"}
            </span>
          </span>
          {settings.storagePath && (
            <button
              type="button"
              onClick={() => updateSettings({ storagePath: "" })}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer shrink-0"
            >
              Reset to Default
            </button>
          )}
        </div>
      </SurfaceCard>

      {/* 2. Billing Defaults, Theme & Layout Density */}
      <SurfaceCard className="space-y-3.5">
        <SectionHeader
          icon={<Layout className="w-4 h-4" />}
          title="Currency, Export Style, Theme & Density"
          description="Personalize your billing currency, PDF/HTML template style, and Orven workspace appearance."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 items-end">
          <div className="min-w-0 space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
              Currency Symbol
            </label>
            <OrvenSelect
              value={settings.currencySymbol}
              onChange={(val) => updateSettings({ currencySymbol: val })}
              options={
                hasCustomCurrency
                  ? [
                      {
                        value: settings.currencySymbol,
                        label: `${settings.currencySymbol} — Custom`,
                      },
                      ...CURRENCY_OPTIONS,
                    ]
                  : CURRENCY_OPTIONS
              }
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
              PDF & HTML Style
            </label>
            <OrvenSelect
              value={settings.exportOptions.themeStyle || "modern"}
              onChange={(val) =>
                updateSettings({
                  exportOptions: {
                    ...settings.exportOptions,
                    themeStyle: val as ExportThemeStyle,
                  },
                })
              }
              options={EXPORT_THEME_OPTIONS}
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
              Theme
            </label>
            <OrvenSelect
              value={theme}
              onChange={(val) => setThemeMode(val as ThemeMode)}
              options={THEME_OPTIONS}
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
              Row Density (Ctrl+Shift+D)
            </label>
            <OrvenSelect
              value={density}
              onChange={(val) => setDensityMode(val as DensityMode)}
              options={DENSITY_OPTIONS}
            />
          </div>
        </div>

        {/* UI Zoom Row */}
        <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-900 dark:text-white">
              UI Zoom
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400">
              Scale workspace text and controls ({UI_ZOOM_MIN}%–{UI_ZOOM_MAX}%) ·{" "}
              <span className="font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                Ctrl++ / Ctrl+- / Ctrl+0
              </span>{" "}
              or{" "}
              <span className="font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                Ctrl+Scroll
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <IconActionButton
              size="md"
              title="Zoom Out (Ctrl+-)"
              disabled={uiScale <= UI_ZOOM_MIN}
              onClick={zoomOut}
            >
              <ZoomOut className="w-4 h-4" />
            </IconActionButton>

            <div className="w-36">
              <OrvenSelect
                value={String(uiScale)}
                onChange={(val) => setUiScaleValue(Number(val))}
                options={zoomOptions}
              />
            </div>

            <IconActionButton
              size="md"
              title="Zoom In (Ctrl++)"
              disabled={uiScale >= UI_ZOOM_MAX}
              onClick={zoomIn}
            >
              <ZoomIn className="w-4 h-4" />
            </IconActionButton>

            <ActionButton
              variant="glass"
              size="md"
              disabled={uiScale === UI_ZOOM_DEFAULT}
              onClick={resetZoom}
              title="Reset UI Zoom to 100% (Ctrl+0)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </ActionButton>
          </div>
        </div>
      </SurfaceCard>

      {/* 3. Export Preferences & Brand Logo */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<FileText className="w-4 h-4" />}
          title="Export Preferences & Invoice Branding"
          description="Customize the logo header and sections included in your exported HTML and PDF bills."
        />

        <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
          {/* Custom Logo Row */}
          <div className="py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-500 dark:text-zinc-400 shrink-0 overflow-hidden p-1">
                {logoPreviewUri ? (
                  <img
                    src={logoPreviewUri}
                    alt="Custom logo preview"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <ImageIcon className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  Invoice Logo
                </div>
                <div className="text-xs text-slate-500 dark:text-zinc-400 truncate max-w-xs">
                  {settings.logoPath
                    ? getFileName(settings.logoPath)
                    : "Optional PNG, JPG, SVG, or WebP shown at the top of exports"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {settings.logoPath && (
                <IconActionButton
                  size="sm"
                  variant="danger"
                  title="Remove logo"
                  onClick={() => updateSettings({ logoPath: "" })}
                >
                  <X className="w-3.5 h-3.5" />
                </IconActionButton>
              )}
              <ActionButton
                variant="glass"
                size="md"
                disabled={pickingLogo}
                onClick={handleBrowseLogo}
              >
                {pickingLogo ? "Choosing..." : "Browse Logo"}
              </ActionButton>
            </div>
          </div>

          {/* Cost Breakdown Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-900 dark:text-white">
                Detailed Cost Breakdown
              </div>
              <div className="text-xs text-slate-500 dark:text-zinc-400">
                Include itemized rate × quantity tables inside exported bills
              </div>
            </div>
            <OrvenSwitch
              checked={settings.exportOptions.showCostBreakdown}
              ariaLabel="Toggle detailed cost breakdown"
              onCheckedChange={(checked) =>
                updateSettings({
                  exportOptions: {
                    ...settings.exportOptions,
                    showCostBreakdown: checked,
                  },
                })
              }
            />
          </div>

          {/* ClickUp Links Toggle */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-900 dark:text-white">
                Show ClickUp Links
              </div>
              <div className="text-xs text-slate-500 dark:text-zinc-400">
                Include direct clickable ClickUp task links in HTML & PDF exports
              </div>
            </div>
            <OrvenSwitch
              checked={settings.exportOptions.showTaskLinks}
              ariaLabel="Toggle ClickUp links"
              onCheckedChange={(checked) =>
                updateSettings({
                  exportOptions: {
                    ...settings.exportOptions,
                    showTaskLinks: checked,
                  },
                })
              }
            />
          </div>
        </div>
      </SurfaceCard>

      {/* 4. Saved Task Templates */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<Bookmark className="w-4 h-4" />}
          title="Saved Task Templates"
          description="Reusable task descriptions you saved from the Task Editor."
          badge={<StatusPill tone="neutral">{templates.length}</StatusPill>}
        />

        {templates.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            No templates saved yet. Click &ldquo;Save as Template&rdquo; inside
            any task editor to reuse recurring deliverables.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {templates.map((tpl) => (
              <div
                key={tpl.name}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100/75 dark:bg-white/[0.03]"
              >
                <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
                  {tpl.name}
                </span>
                <IconActionButton
                  size="sm"
                  variant="danger"
                  title="Delete template"
                  onClick={() => {
                    updateSettings(
                      {
                        taskTemplates: templates.filter(
                          (t) => t.name !== tpl.name
                        ),
                      },
                      true
                    );
                    showToast(`Removed template "${tpl.name}".`);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </IconActionButton>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* 5. Keyboard Shortcuts */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<Keyboard className="w-4 h-4" />}
          title="Keyboard Shortcuts"
          description="Quick workspace actions available anywhere in WorkBills."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {KEYBOARD_SHORTCUTS.map((sc) => (
            <div
              key={sc.label}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100/75 dark:bg-white/[0.03]"
            >
              <span className="text-xs text-slate-700 dark:text-zinc-300 truncate">
                {sc.label}
              </span>
              <kbd className="font-mono text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-white dark:bg-white/[0.07] text-slate-700 dark:text-zinc-200 shrink-0">
                {sc.keys}
              </kbd>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* 6. Software Updates */}
      <SurfaceCard
        glow={
          updateStatus === "available" || updateStatus === "downloaded"
            ? "emerald"
            : "none"
        }
        className="space-y-3"
      >
        <SectionHeader
          icon={<Download className="w-4 h-4" />}
          title="Software Updates"
          description={`Installed: v${appVersion} · Last checked: ${formattedLastChecked}`}
          badge={
            updateStatus === "available" && updateInfo ? (
              <StatusPill tone="emerald" dot>
                v{updateInfo.latestVersion} available
              </StatusPill>
            ) : updateStatus === "downloaded" ? (
              <StatusPill tone="emerald" dot>
                Ready to install
              </StatusPill>
            ) : updateStatus === "downloading" ? (
              <StatusPill tone="sky" dot>
                Downloading {downloadProgress?.percent ?? 0}%
              </StatusPill>
            ) : updateStatus === "up-to-date" ? (
              <StatusPill tone="neutral">Up to date</StatusPill>
            ) : updateStatus === "checking" ? (
              <StatusPill tone="neutral">Checking...</StatusPill>
            ) : updateStatus === "error" ? (
              <StatusPill tone="rose">Check failed</StatusPill>
            ) : undefined
          }
          actions={
            <ActionButton
              variant="glass"
              size="md"
              disabled={
                updateStatus === "checking" || updateStatus === "downloading"
              }
              onClick={() => checkForUpdates(true)}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  updateStatus === "checking" ? "animate-spin" : ""
                }`}
              />
              <span>
                {updateStatus === "checking"
                  ? "Checking..."
                  : "Check for Updates"}
              </span>
            </ActionButton>
          }
        />

        {/* Available / Downloading / Downloaded Update Panel */}
        {updateInfo?.hasUpdate &&
          (updateStatus === "available" ||
            updateStatus === "downloading" ||
            updateStatus === "downloaded") && (
            <OrvenSubpanel className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {updateInfo.releaseName ||
                        `WorkBills v${updateInfo.latestVersion}`}
                    </span>
                    <StatusPill tone="emerald">
                      <span className="font-mono text-[10px]">
                        v{updateInfo.latestVersion}
                      </span>
                    </StatusPill>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                    {formattedPublishedAt && (
                      <span>Released {formattedPublishedAt}</span>
                    )}
                    {selectedAsset && (
                      <span>
                        {formattedPublishedAt ? " · " : ""}
                        <span className="font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                          {selectedAsset.name}
                        </span>
                        {selectedAsset.size > 0
                          ? ` (${formatBytes(selectedAsset.size)})`
                          : ""}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {updateStatus === "downloaded" && downloadedPath ? (
                    <>
                      <ActionButton
                        variant="glass"
                        size="md"
                        onClick={revealDownloadedUpdate}
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Show in Folder</span>
                      </ActionButton>
                      <ActionButton
                        variant="pearl"
                        size="md"
                        onClick={installDownloadedUpdate}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Run Installer</span>
                      </ActionButton>
                    </>
                  ) : (
                    <>
                      <ActionButton
                        variant="glass"
                        size="md"
                        onClick={() =>
                          backendService.openExternalUrl(updateInfo.releaseUrl)
                        }
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Release Notes</span>
                      </ActionButton>
                      <ActionButton
                        variant="pearl"
                        size="md"
                        disabled={updateStatus === "downloading"}
                        onClick={() =>
                          downloadUpdate(selectedAsset || undefined)
                        }
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {updateStatus === "downloading"
                            ? "Downloading..."
                            : "Download Update"}
                        </span>
                      </ActionButton>
                    </>
                  )}
                </div>
              </div>

              {/* Package Selector when multiple Windows assets exist */}
              {updateInfo.assets.length > 1 &&
                updateStatus === "available" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Download package
                    </span>
                    <div className="w-full sm:w-72">
                      <OrvenSelect
                        value={selectedAsset?.name || ""}
                        onChange={(val) => setSelectedAssetName(val)}
                        options={updateInfo.assets.map((asset) => ({
                          value: asset.name,
                          label: `${getAssetDisplayLabel(asset)}${
                            asset.size > 0
                              ? ` · ${formatBytes(asset.size)}`
                              : ""
                          }`,
                        }))}
                      />
                    </div>
                  </div>
                )}

              {/* Live Download Progress Meter */}
              {updateStatus === "downloading" && downloadProgress && (
                <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-zinc-300 tabular-nums">
                    <span className="truncate font-mono text-[11px]">
                      {downloadedAssetName || selectedAsset?.name}
                    </span>
                    <span className="shrink-0 text-slate-500 dark:text-zinc-400">
                      {formatBytes(downloadProgress.downloaded)}
                      {downloadProgress.total > 0
                        ? ` / ${formatBytes(downloadProgress.total)}`
                        : ""}
                    </span>
                  </div>
                  <SegmentedMeter
                    percent={downloadProgress.percent}
                    segments={32}
                    tone="emerald"
                    label={`${downloadProgress.percent}%`}
                  />
                </div>
              )}

              {/* Downloaded Confirmation */}
              {updateStatus === "downloaded" && downloadedPath && (
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.06] text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Saved to{" "}
                    <span className="font-mono text-[11px]">
                      {downloadedPath}
                    </span>
                  </span>
                </div>
              )}

              {/* Clean Release Highlights */}
              {releaseHighlights.length > 0 && (
                <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    What&apos;s New
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-zinc-300 list-disc pl-4">
                    {releaseHighlights.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </OrvenSubpanel>
          )}

        {/* Up-to-date note */}
        {updateStatus === "up-to-date" && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-100/75 dark:bg-white/[0.03] text-xs text-slate-600 dark:text-zinc-300">
            <span className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                You&apos;re running the latest release of WorkBills (
                <span className="font-mono">v{appVersion}</span>).
              </span>
            </span>
            <button
              type="button"
              onClick={() =>
                backendService.openExternalUrl(
                  updateInfo?.releaseUrl || RELEASES_PAGE_URL
                )
              }
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer shrink-0"
            >
              View Releases
            </button>
          </div>
        )}

        {/* Error banner (manual check or download failure) */}
        {updateError && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
            <span className="min-w-0">{updateError}</span>
            <button
              type="button"
              onClick={() => backendService.openExternalUrl(RELEASES_PAGE_URL)}
              className="font-medium underline cursor-pointer shrink-0"
            >
              Open GitHub Releases
            </button>
          </div>
        )}

        {/* Auto-check toggle */}
        <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-900 dark:text-white">
              Check for Updates Automatically
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400">
              Silently check GitHub Releases on launch when online without
              interrupting offline work
            </div>
          </div>
          <OrvenSwitch
            checked={settings.autoCheckUpdates !== false}
            ariaLabel="Toggle automatic update checks"
            onCheckedChange={(checked) =>
              updateSettings({ autoCheckUpdates: checked })
            }
          />
        </div>
      </SurfaceCard>

      {/* 7. About Card */}
      <SurfaceCard className="!py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
          <span className="font-semibold text-slate-700 dark:text-zinc-200">
            WorkBills
          </span>
          <span className="font-mono">v{appVersion}</span>
          <span>·</span>
          <span>Offline-first Work Billing &amp; Invoicing</span>
        </div>
        <span className="font-mono text-[11px] text-slate-400 dark:text-zinc-500">
          Orven UI · Tauri v2 + React
        </span>
      </SurfaceCard>
    </div>
  );
};

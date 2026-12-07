import React, { useEffect, useState } from "react";
import {
  Bookmark,
  FileText,
  FolderOpen,
  HardDrive,
  ImageIcon,
  Info,
  Keyboard,
  Layout,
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
  ActionButton,
  IconActionButton,
  OrvenInput,
  OrvenSelect,
  OrvenSwitch,
  SectionHeader,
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
  } = useAppContext();

  const [folderInput, setFolderInput] = useState(settings.storagePath || "");
  const [pickingFolder, setPickingFolder] = useState(false);
  const [pickingLogo, setPickingLogo] = useState(false);
  const [logoPreviewUri, setLogoPreviewUri] = useState<string | null>(null);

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

      {/* 6. About Card */}
      <SurfaceCard className="!py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
          <span className="font-semibold text-slate-700 dark:text-zinc-200">
            WorkBills
          </span>
          <span className="font-mono">v2.0.200</span>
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

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Briefcase,
  CalendarRange,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Hash,
  ImageIcon,
  Info,
  Keyboard,
  Layout,
  Palette,
  Receipt,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Upload,
  UserCheck,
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
import {
  BillingCycle,
  DensityMode,
  ExportThemeStyle,
  InvoiceDefaults,
  PeriodCycleMode,
  SenderProfile,
  SequenceResetPolicy,
  SettingsSection,
  ThemeMode,
} from "../types";
import {
  BILLING_CYCLE_OPTIONS,
  MONTHLY_DAY_OPTIONS,
  PERIOD_CYCLE_MODE_OPTIONS,
  WEEKDAY_OPTIONS,
  buildDefaultBillDates,
  clampDayOfMonth,
  computePeriodForBillingDate,
  diffDaysInclusive,
  formatDateLong,
  formatDateRange,
  formatDateWithWeekday,
  formatOrdinal,
  getBillingCycleLabel,
  getWeekdayName,
  normalizeBillingSchedule,
  parseYmd,
  toYmd,
} from "../utils/billingDates";
import { backendService } from "../services/backend";
import {
  RELEASES_PAGE_URL,
  extractReleaseHighlights,
  formatBytes,
  getAssetDisplayLabel,
} from "../utils/updater";
import {
  INVOICE_NUMBER_PATTERN_PRESETS,
  INVOICE_TITLE_PATTERN_PRESETS,
  NormalizedExportOptions,
  PAYMENT_TERMS_OPTIONS,
  SEQUENCE_RESET_OPTIONS,
  computeNextSequenceNumber,
  deriveClientCode,
  formatInvoiceNumberFromPattern,
  formatLinkedInvoiceTitle,
  normalizeExportOptions,
  normalizeInvoiceDefaults,
  normalizeInvoiceNumbering,
  normalizeSenderProfile,
} from "../utils/invoiceMeta";
import { ORVEN_EASE, ORVEN_SPRING } from "../utils/motion";
import {
  ActionButton,
  IconActionButton,
  OrvenCollapse,
  OrvenInput,
  OrvenSelect,
  OrvenSubpanel,
  OrvenSwitch,
  SectionHeader,
  SegmentedMeter,
  SegmentedTabs,
  StatusPill,
  SurfaceCard,
} from "./ui/OrvenUI";

const CURRENCY_OPTIONS = [
  { value: "$", label: "$ - US Dollar (USD)" },
  { value: "₹", label: "₹ - Indian Rupee (INR)" },
  { value: "€", label: "€ - Euro (EUR)" },
  { value: "£", label: "£ - British Pound (GBP)" },
  { value: "¥", label: "¥ - Japanese Yen (JPY)" },
  { value: "A$", label: "A$ - Australian Dollar" },
  { value: "C$", label: "C$ - Canadian Dollar" },
];

const EXPORT_THEME_OPTIONS: { value: ExportThemeStyle; label: string }[] = [
  { value: "modern", label: "Modern (Emerald Accent)" },
  { value: "minimalist", label: "Minimalist (Editorial)" },
  { value: "corporate", label: "Corporate (Navy & Slate)" },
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

const ZOOM_PRESET_VALUES = [
  75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 135, 150,
];

const KEYBOARD_SHORTCUTS: { label: string; keys: string }[] = [
  { label: "Command Palette (or /)", keys: "Ctrl + K" },
  { label: "Save Active Bill", keys: "Ctrl + S" },
  { label: "Add New Task (Editor)", keys: "Ctrl + N" },
  { label: "Filter Lists / Search", keys: "Ctrl + F" },
  { label: "Toggle Sidebar", keys: "Ctrl + B" },
  { label: "Toggle Row Density", keys: "Ctrl + Shift + D" },
  { label: "Zoom In / Out", keys: "Ctrl + + / -" },
  { label: "Reset UI Zoom (100%)", keys: "Ctrl + 0" },
  { label: "Mouse Wheel Zoom", keys: "Ctrl + Scroll" },
  { label: "Bold / Italic / Underline (Notes)", keys: "Ctrl + B / I / U" },
  { label: "Insert / Edit Link (Notes)", keys: "Ctrl + K" },
  { label: "Close Active Modal", keys: "Esc" },
];

const REPORT_DETAIL_SWITCHES: {
  key: keyof NormalizedExportOptions;
  label: string;
  description: string;
}[] = [
  {
    key: "showLogo",
    label: "Invoice Logo",
    description: "Display your uploaded brand logo in the header",
  },
  {
    key: "showSenderDetails",
    label: "From (Business Profile)",
    description: "Include your business name, address, email & tax ID",
  },
  {
    key: "showClientDetails",
    label: "Bill To (Client Details)",
    description: "Include the selected client's company & contact details",
  },
  {
    key: "showInvoiceNumber",
    label: "Invoice #",
    description: "Show the invoice number in the metadata block",
  },
  {
    key: "showInvoiceDate",
    label: "Invoice Date",
    description: "Show the issue / invoice date",
  },
  {
    key: "showDueDate",
    label: "Due Date",
    description: "Show the payment due date when set on the bill",
  },
  {
    key: "showServicePeriod",
    label: "Service Period",
    description: "Show the covered date range for the work",
  },
  {
    key: "showBillingCycle",
    label: "Billing Cycle",
    description: "Show Weekly / Monthly / Daily / Custom cycle label",
  },
  {
    key: "showPoNumber",
    label: "PO / Reference #",
    description: "Show client purchase order or reference number when present",
  },
  {
    key: "showStatusBadge",
    label: "Status Badge",
    description: "Show Paid / Overdue / Sent badge in the report header",
  },
  {
    key: "showCostBreakdown",
    label: "Detailed Cost Breakdown",
    description: "Include itemized rate x quantity tables inside tasks",
  },
  {
    key: "showTaskAssets",
    label: "Deliverable Asset Links",
    description: "Include attached asset links inside exported tasks",
  },
  {
    key: "showPaymentDetails",
    label: "Payment Instructions",
    description: "Include bank / UPI / PayPal / Wise payment instructions",
  },
  {
    key: "showNotes",
    label: "Footer Notes & Terms",
    description: "Include invoice notes and thank-you message at the bottom",
  },
];

const SETTINGS_CATEGORIES: {
  id: SettingsSection;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "business",
    label: "Business & Billing",
    shortLabel: "Business",
    subtitle: "Profile, schedule, numbering & defaults",
    icon: <Briefcase className="w-4 h-4" />,
  },
  {
    id: "exports",
    label: "Branding & Exports",
    shortLabel: "Exports",
    subtitle: "Style, logo & 14 report field toggles",
    icon: <Palette className="w-4 h-4" />,
  },
  {
    id: "appearance",
    label: "Appearance & Shortcuts",
    shortLabel: "Appearance",
    subtitle: "Theme, density, UI zoom & hotkeys",
    icon: <SlidersHorizontal className="w-4 h-4" />,
  },
  {
    id: "storage",
    label: "Storage & Updates",
    shortLabel: "Storage",
    subtitle: "SQLite folder, backups & updates",
    icon: <HardDrive className="w-4 h-4" />,
  },
];

export const SettingsPanel: React.FC = () => {
  const {
    settings,
    history,
    defaultStoragePath,
    dbPath,
    dbSizeBytes,
    settingsSection,
    setSettingsSection,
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
    exportJsonBackup,
    importJsonBackup,
    revealDatabaseFile,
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

  // Sender Profile local draft
  const [senderDraft, setSenderDraft] = useState<SenderProfile>(() =>
    normalizeSenderProfile(settings.senderProfile)
  );
  // Invoice Defaults local draft
  const [defaultsDraft, setDefaultsDraft] = useState<InvoiceDefaults>(() =>
    normalizeInvoiceDefaults(settings.invoiceDefaults)
  );
  // Numbering local draft
  const [prefixDraft, setPrefixDraft] = useState(
    normalizeInvoiceNumbering(settings.invoiceNumbering).prefix
  );
  const [patternDraft, setPatternDraft] = useState(
    normalizeInvoiceNumbering(settings.invoiceNumbering).pattern
  );
  const [titlePatternDraft, setTitlePatternDraft] = useState(
    normalizeInvoiceNumbering(settings.invoiceNumbering).titlePattern
  );
  const [nextSeqDraft, setNextSeqDraft] = useState<string>("");

  useEffect(() => {
    setSenderDraft(normalizeSenderProfile(settings.senderProfile));
  }, [settings.senderProfile]);

  useEffect(() => {
    setDefaultsDraft(normalizeInvoiceDefaults(settings.invoiceDefaults));
  }, [settings.invoiceDefaults]);

  useEffect(() => {
    const cfg = normalizeInvoiceNumbering(settings.invoiceNumbering);
    setPrefixDraft(cfg.prefix);
    setPatternDraft(cfg.pattern);
    setTitlePatternDraft(cfg.titlePattern);
  }, [settings.invoiceNumbering]);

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

  const isFolderDirty =
    folderInput.trim() !== (settings.storagePath || "").trim();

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

  const clients = useMemo(() => settings.clients || [], [settings.clients]);
  const exportOpts = useMemo(
    () => normalizeExportOptions(settings.exportOptions),
    [settings.exportOptions]
  );
  const numberingCfg = useMemo(
    () => normalizeInvoiceNumbering(settings.invoiceNumbering),
    [settings.invoiceNumbering]
  );
  const savedSender = useMemo(
    () => normalizeSenderProfile(settings.senderProfile),
    [settings.senderProfile]
  );
  const savedDefaults = useMemo(
    () => normalizeInvoiceDefaults(settings.invoiceDefaults),
    [settings.invoiceDefaults]
  );

  const isSenderDirty =
    JSON.stringify(senderDraft) !== JSON.stringify(savedSender);
  const isDefaultsDirty =
    JSON.stringify(defaultsDraft) !== JSON.stringify(savedDefaults);
  const isNumberingDirty =
    prefixDraft.trim() !== numberingCfg.prefix ||
    patternDraft.trim() !== numberingCfg.pattern ||
    titlePatternDraft.trim() !== numberingCfg.titlePattern ||
    nextSeqDraft.trim() !== "";

  const billingSchedule = useMemo(
    () => normalizeBillingSchedule(settings.billingSchedule),
    [settings.billingSchedule]
  );
  const nextSchedulePreview = useMemo(
    () =>
      buildDefaultBillDates(billingSchedule.defaultCycle, billingSchedule),
    [billingSchedule]
  );

  const nextSeqInfo = useMemo(
    () =>
      computeNextSequenceNumber(
        nextSchedulePreview.billingDate,
        history,
        numberingCfg
      ),
    [nextSchedulePreview.billingDate, history, numberingCfg]
  );

  const sampleClient = useMemo(() => {
    if (settings.defaultClientId) {
      const def = clients.find((c) => c.id === settings.defaultClientId);
      if (def) return def;
    }
    return clients[0] || null;
  }, [clients, settings.defaultClientId]);

  const effectivePreviewSeq =
    nextSeqDraft.trim() && Number(nextSeqDraft) > 0
      ? Math.round(Number(nextSeqDraft))
      : nextSeqInfo.nextSeq;

  const previewInvoiceNum = useMemo(
    () =>
      formatInvoiceNumberFromPattern({
        pattern: patternDraft || numberingCfg.pattern,
        prefix: prefixDraft || numberingCfg.prefix,
        billingDateYmd: nextSchedulePreview.billingDate,
        sequence: effectivePreviewSeq,
        clientCode: sampleClient
          ? deriveClientCode(sampleClient.name, sampleClient.code)
          : "ACME",
      }),
    [
      patternDraft,
      prefixDraft,
      numberingCfg.pattern,
      numberingCfg.prefix,
      nextSchedulePreview.billingDate,
      effectivePreviewSeq,
      sampleClient,
    ]
  );

  const previewInvoiceTitle = useMemo(
    () =>
      formatLinkedInvoiceTitle({
        titlePattern: titlePatternDraft || numberingCfg.titlePattern,
        invoiceNumber: previewInvoiceNum,
        billingDateYmd: nextSchedulePreview.billingDate,
        billingCycle: billingSchedule.defaultCycle,
        periodStart: nextSchedulePreview.periodStart,
        periodEnd: nextSchedulePreview.periodEnd,
        clientName: sampleClient?.name || "Acme Corp",
      }),
    [
      titlePatternDraft,
      numberingCfg.titlePattern,
      previewInvoiceNum,
      nextSchedulePreview.billingDate,
      nextSchedulePreview.periodStart,
      nextSchedulePreview.periodEnd,
      billingSchedule.defaultCycle,
      sampleClient?.name,
    ]
  );

  const handleSaveSenderProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({ senderProfile: senderDraft });
  };

  const handleSaveInvoiceDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({ invoiceDefaults: defaultsDraft });
  };

  const handleSaveNumbering = async (e: React.FormEvent) => {
    e.preventDefault();
    const counters = { ...(numberingCfg.sequenceCounters || {}) };
    if (nextSeqDraft.trim() && Number(nextSeqDraft) >= 1) {
      counters[nextSeqInfo.scopeKey] = Math.max(
        0,
        Math.round(Number(nextSeqDraft)) - 1
      );
    }
    await updateSettings({
      invoiceNumbering: {
        ...numberingCfg,
        prefix: prefixDraft.trim() || "INV",
        pattern: patternDraft.trim() || numberingCfg.pattern,
        titlePattern: titlePatternDraft.trim() || numberingCfg.titlePattern,
        sequenceCounters: counters,
      },
    });
    setNextSeqDraft("");
  };

  const nextPreviewDays = diffDaysInclusive(
    nextSchedulePreview.periodStart,
    nextSchedulePreview.periodEnd
  );

  const monthlyFebExample = useMemo(() => {
    if (
      billingSchedule.defaultCycle !== "monthly" ||
      billingSchedule.monthlyBillingDay < 29
    ) {
      return null;
    }
    const { year } = parseYmd(nextSchedulePreview.billingDate);
    const febDay = clampDayOfMonth(year, 1, billingSchedule.monthlyBillingDay);
    const febBillYmd = toYmd(year, 1, febDay);
    const febPeriod = computePeriodForBillingDate(
      "monthly",
      febBillYmd,
      billingSchedule
    );
    return {
      year,
      billingDate: febBillYmd,
      periodStart: febPeriod.periodStart,
      periodEnd: febPeriod.periodEnd,
    };
  }, [billingSchedule, nextSchedulePreview.billingDate]);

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

  const hasUpdateBadge =
    updateStatus === "downloaded" ||
    updateStatus === "available" ||
    updateStatus === "downloading";

  return (
    <div className="fl-stack">
      {/* Compact Horizontal Category Bar (< lg) */}
      <div className="lg:hidden overflow-x-auto max-w-full pb-0.5">
        <SegmentedTabs<SettingsSection>
          size="sm"
          value={settingsSection}
          onChange={setSettingsSection}
          className="!flex-nowrap w-max min-w-full sm:min-w-0"
          options={SETTINGS_CATEGORIES.map((cat) => ({
            value: cat.id,
            label: cat.shortLabel,
            badge:
              cat.id === "storage" && hasUpdateBadge
                ? updateStatus === "downloaded"
                  ? "Ready"
                  : "Update"
                : undefined,
          }))}
          ariaLabel="Settings category"
        />
      </div>

      {/* Desktop Two-Column Settings Hub (Sticky Category Sidebar + Active Section) */}
      <div className="grid grid-cols-1 lg:grid-cols-[14.25rem_minmax(0,1fr)] fl-grid-gap items-start">
        {/* Left Settings Sub-Sidebar (Desktop lg+) */}
        <aside className="hidden lg:block sticky top-0 space-y-2">
          <SurfaceCard noPadding className="p-2 space-y-1">
            {SETTINGS_CATEGORIES.map((cat) => {
              const active = settingsSection === cat.id;
              const badgeText =
                cat.id === "storage" && hasUpdateBadge
                  ? updateStatus === "downloaded"
                    ? "Ready"
                    : "Update"
                  : undefined;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSettingsSection(cat.id)}
                  aria-current={active ? "page" : undefined}
                  className={`w-full relative flex items-start gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer ${
                    active
                      ? "text-white"
                      : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100/90 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-zinc-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="orven-settings-tab-active"
                      transition={ORVEN_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-slate-900 dark:bg-white/[0.08]"
                    />
                  )}
                  <span
                    className={`relative z-10 mt-0.5 shrink-0 transition-colors ${
                      active
                        ? "text-emerald-400"
                        : "text-slate-400 dark:text-zinc-500"
                    }`}
                  >
                    {cat.icon}
                  </span>
                  <span className="relative z-10 min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-xs font-semibold truncate ${
                          active
                            ? "text-white"
                            : "text-slate-800 dark:text-zinc-200"
                        }`}
                      >
                        {cat.label}
                      </span>
                      {badgeText && (
                        <span className="px-1.5 py-0.5 rounded-md text-[0.625rem] leading-none font-semibold bg-emerald-500/20 text-emerald-400 shrink-0">
                          {badgeText}
                        </span>
                      )}
                    </span>
                    <span
                      className={`block text-[0.6875rem] leading-snug mt-0.5 truncate ${
                        active
                          ? "text-slate-300 dark:text-zinc-400"
                          : "text-slate-400 dark:text-zinc-500"
                      }`}
                    >
                      {cat.subtitle}
                    </span>
                  </span>
                </button>
              );
            })}
          </SurfaceCard>
        </aside>

        {/* Active Settings Category Content */}
        <div className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            {settingsSection === "business" && (
              <motion.div
                key="settings-business"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: ORVEN_EASE }}
                className="fl-stack"
              >
                {/* 1. Your Business / Sender Profile (From) */}
                <SurfaceCard className="space-y-3.5">
                  <SectionHeader
                    icon={<UserCheck className="w-4 h-4" />}
                    title="Your Business Profile (From)"
                    description="Shown in the From section of exported HTML & PDF invoices."
                    actions={
                      <ActionButton
                        variant={isSenderDirty ? "pearl" : "glass"}
                        size="md"
                        disabled={!isSenderDirty}
                        onClick={handleSaveSenderProfile}
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Profile</span>
                      </ActionButton>
                    }
                  />

                  <form onSubmit={handleSaveSenderProfile} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Business / Full Name
                        </label>
                        <OrvenInput
                          size="md"
                          value={senderDraft.name}
                          onChange={(e) =>
                            setSenderDraft({
                              ...senderDraft,
                              name: e.target.value,
                            })
                          }
                          placeholder="e.g. Acme Design Studio"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Contact Name / Role
                        </label>
                        <OrvenInput
                          size="md"
                          value={senderDraft.contactName || ""}
                          onChange={(e) =>
                            setSenderDraft({
                              ...senderDraft,
                              contactName: e.target.value,
                            })
                          }
                          placeholder="Optional"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Email
                        </label>
                        <OrvenInput
                          size="md"
                          type="email"
                          value={senderDraft.email || ""}
                          onChange={(e) =>
                            setSenderDraft({
                              ...senderDraft,
                              email: e.target.value,
                            })
                          }
                          placeholder="hello@yourdomain.com"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Phone
                        </label>
                        <OrvenInput
                          size="md"
                          value={senderDraft.phone || ""}
                          onChange={(e) =>
                            setSenderDraft({
                              ...senderDraft,
                              phone: e.target.value,
                            })
                          }
                          placeholder="+1 (555) 000-0000"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Website
                        </label>
                        <OrvenInput
                          size="md"
                          value={senderDraft.website || ""}
                          onChange={(e) =>
                            setSenderDraft({
                              ...senderDraft,
                              website: e.target.value,
                            })
                          }
                          placeholder="https://yourstudio.com"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Tax ID / GST / VAT / EIN
                        </label>
                        <OrvenInput
                          size="md"
                          value={senderDraft.taxId || ""}
                          onChange={(e) =>
                            setSenderDraft({
                              ...senderDraft,
                              taxId: e.target.value,
                            })
                          }
                          placeholder="Optional"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                        Business Address
                      </label>
                      <textarea
                        rows={2}
                        value={senderDraft.address || ""}
                        onChange={(e) =>
                          setSenderDraft({
                            ...senderDraft,
                            address: e.target.value,
                          })
                        }
                        placeholder="Street address, City, State / Postal Code, Country"
                        className="w-full rounded-xl px-3 py-2 text-xs bg-slate-100/90 dark:bg-[#090b10]/90 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 border border-slate-200/80 dark:border-white/[0.08] focus:outline-none focus:border-emerald-500/60 transition-colors resize-none"
                      />
                    </div>
                  </form>
                </SurfaceCard>

                {/* 2. Billing Schedule & Cadence */}
                <SurfaceCard className="space-y-3.5">
                  <SectionHeader
                    icon={<CalendarRange className="w-4 h-4" />}
                    title="Billing Schedule & Cadence"
                    description="Choose your default billing cycle and cadence preferences for new bills."
                    badge={
                      <StatusPill tone="emerald">
                        {getBillingCycleLabel(billingSchedule.defaultCycle)}
                      </StatusPill>
                    }
                  />

                  <div
                    className={`grid grid-cols-1 gap-3.5 items-end ${
                      billingSchedule.defaultCycle === "weekly" ||
                      billingSchedule.defaultCycle === "monthly"
                        ? "sm:grid-cols-3"
                        : "sm:grid-cols-2"
                    }`}
                  >
                    <div className="min-w-0 space-y-1.5">
                      <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
                        Default Billing Cycle
                      </label>
                      <OrvenSelect
                        value={billingSchedule.defaultCycle}
                        onChange={(val) =>
                          updateSettings({
                            billingSchedule: {
                              ...billingSchedule,
                              defaultCycle: val as BillingCycle,
                            },
                          })
                        }
                        options={BILLING_CYCLE_OPTIONS}
                      />
                    </div>

                    {billingSchedule.defaultCycle === "weekly" && (
                      <>
                        <div className="min-w-0 space-y-1.5">
                          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
                            Weekly Billing Day
                          </label>
                          <OrvenSelect
                            value={String(billingSchedule.weeklyBillingDay)}
                            onChange={(val) =>
                              updateSettings({
                                billingSchedule: {
                                  ...billingSchedule,
                                  weeklyBillingDay: Number(val),
                                },
                              })
                            }
                            options={WEEKDAY_OPTIONS.map((d) => ({
                              value: d.value,
                              label: d.label,
                            }))}
                          />
                        </div>

                        <div className="min-w-0 space-y-1.5">
                          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
                            Period Cycle
                          </label>
                          <OrvenSelect
                            value={billingSchedule.weeklyPeriodMode}
                            onChange={(val) =>
                              updateSettings({
                                billingSchedule: {
                                  ...billingSchedule,
                                  weeklyPeriodMode: val as PeriodCycleMode,
                                },
                              })
                            }
                            options={PERIOD_CYCLE_MODE_OPTIONS}
                          />
                        </div>
                      </>
                    )}

                    {billingSchedule.defaultCycle === "monthly" && (
                      <>
                        <div className="min-w-0 space-y-1.5">
                          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
                            Monthly Billing Date
                          </label>
                          <OrvenSelect
                            value={String(billingSchedule.monthlyBillingDay)}
                            onChange={(val) =>
                              updateSettings({
                                billingSchedule: {
                                  ...billingSchedule,
                                  monthlyBillingDay: Number(val),
                                },
                              })
                            }
                            options={MONTHLY_DAY_OPTIONS}
                          />
                        </div>

                        <div className="min-w-0 space-y-1.5">
                          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 truncate">
                            Period Cycle
                          </label>
                          <OrvenSelect
                            value={billingSchedule.monthlyPeriodMode}
                            onChange={(val) =>
                              updateSettings({
                                billingSchedule: {
                                  ...billingSchedule,
                                  monthlyPeriodMode: val as PeriodCycleMode,
                                },
                              })
                            }
                            options={PERIOD_CYCLE_MODE_OPTIONS}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Dynamic How-It-Bills Preview Box */}
                  <OrvenSubpanel className="text-xs">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={billingSchedule.defaultCycle}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15, ease: ORVEN_EASE }}
                        className="space-y-2"
                      >
                        {billingSchedule.defaultCycle === "weekly" && (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-zinc-300">
                                Bills every{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {getWeekdayName(
                                    billingSchedule.weeklyBillingDay
                                  )}
                                </strong>{" "}
                                covering the 7-day window{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {getWeekdayName(
                                    billingSchedule.weeklyPeriodMode ===
                                      "next-day"
                                      ? billingSchedule.weeklyBillingDay
                                      : billingSchedule.weeklyBillingDay + 1,
                                    "short"
                                  )}{" "}
                                  to{" "}
                                  {getWeekdayName(
                                    billingSchedule.weeklyPeriodMode ===
                                      "next-day"
                                      ? billingSchedule.weeklyBillingDay - 1
                                      : billingSchedule.weeklyBillingDay,
                                    "short"
                                  )}
                                </strong>{" "}
                                (
                                {billingSchedule.weeklyPeriodMode === "next-day"
                                  ? "ends the day before billing"
                                  : "ends on billing day"}
                                ).
                              </span>
                              <StatusPill tone="neutral">
                                {billingSchedule.weeklyPeriodMode === "next-day"
                                  ? "Next-Day Billing"
                                  : "Rolling (Same-Day)"}
                              </StatusPill>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-slate-200/70 dark:border-white/[0.05] tabular-nums">
                              <span className="text-slate-500 dark:text-zinc-400">
                                Next billing date:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateWithWeekday(
                                    nextSchedulePreview.billingDate
                                  )}
                                </strong>
                              </span>
                              <span className="text-slate-500 dark:text-zinc-400">
                                Covered period:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateRange(
                                    nextSchedulePreview.periodStart,
                                    nextSchedulePreview.periodEnd,
                                    "short"
                                  )}
                                </strong>{" "}
                                ({nextPreviewDays} days)
                              </span>
                            </div>
                          </>
                        )}

                        {billingSchedule.defaultCycle === "monthly" && (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-zinc-300">
                                Bills on the{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatOrdinal(
                                    billingSchedule.monthlyBillingDay
                                  )}
                                </strong>{" "}
                                of each month{" "}
                                {billingSchedule.monthlyPeriodMode === "next-day"
                                  ? "covering the prior monthly cycle ending the day before billing."
                                  : "covering the rolling monthly cycle ending on that billing date."}
                              </span>
                              <StatusPill tone="neutral">
                                {billingSchedule.monthlyPeriodMode === "next-day"
                                  ? "Next-Day Billing"
                                  : "Rolling (Same-Day)"}
                              </StatusPill>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-slate-200/70 dark:border-white/[0.05] tabular-nums">
                              <span className="text-slate-500 dark:text-zinc-400">
                                Next billing date:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateLong(
                                    nextSchedulePreview.billingDate
                                  )}
                                </strong>
                              </span>
                              <span className="text-slate-500 dark:text-zinc-400">
                                Covered period:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateRange(
                                    nextSchedulePreview.periodStart,
                                    nextSchedulePreview.periodEnd,
                                    "short"
                                  )}
                                </strong>{" "}
                                ({nextPreviewDays} days)
                              </span>
                            </div>
                            {monthlyFebExample && (
                              <div className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                                Shorter months automatically fit to their last
                                day, e.g.{" "}
                                <span className="text-slate-700 dark:text-zinc-300">
                                  {formatDateLong(monthlyFebExample.billingDate)}
                                </span>{" "}
                                (Period:{" "}
                                {formatDateRange(
                                  monthlyFebExample.periodStart,
                                  monthlyFebExample.periodEnd,
                                  "short"
                                )}
                                ).
                              </div>
                            )}
                          </>
                        )}

                        {billingSchedule.defaultCycle === "daily" && (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-zinc-300">
                                Creates single-day bills where the billing date
                                and covered date are the same day.
                              </span>
                              <StatusPill tone="neutral">Single Day</StatusPill>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-slate-200/70 dark:border-white/[0.05] tabular-nums">
                              <span className="text-slate-500 dark:text-zinc-400">
                                Next billing date:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateWithWeekday(
                                    nextSchedulePreview.billingDate
                                  )}
                                </strong>
                              </span>
                              <span className="text-slate-500 dark:text-zinc-400">
                                Covered date:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateLong(
                                    nextSchedulePreview.periodStart
                                  )}
                                </strong>{" "}
                                (1 day)
                              </span>
                            </div>
                          </>
                        )}

                        {billingSchedule.defaultCycle === "custom" && (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-zinc-300">
                                Opens New Bill ready for any custom start date,
                                end date, and independent billing date.
                              </span>
                              <StatusPill tone="neutral">
                                Flexible Range
                              </StatusPill>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-slate-200/70 dark:border-white/[0.05] tabular-nums">
                              <span className="text-slate-500 dark:text-zinc-400">
                                Default billing date:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateLong(
                                    nextSchedulePreview.billingDate
                                  )}
                                </strong>
                              </span>
                              <span className="text-slate-500 dark:text-zinc-400">
                                Initial seed range:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  {formatDateRange(
                                    nextSchedulePreview.periodStart,
                                    nextSchedulePreview.periodEnd,
                                    "short"
                                  )}
                                </strong>{" "}
                                (editable per bill)
                              </span>
                            </div>
                          </>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </OrvenSubpanel>
                </SurfaceCard>

                {/* 3. Invoice Numbering & Linked Titles */}
                <SurfaceCard className="space-y-3.5">
                  <SectionHeader
                    icon={<Hash className="w-4 h-4" />}
                    title="Invoice Numbering & Linked Titles"
                    description="Token-based invoice numbers with a high-water sequence guard and auto-synced invoice titles."
                    actions={
                      <ActionButton
                        variant={isNumberingDirty ? "pearl" : "glass"}
                        size="md"
                        disabled={!isNumberingDirty}
                        onClick={handleSaveNumbering}
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Format</span>
                      </ActionButton>
                    }
                  />

                  <form onSubmit={handleSaveNumbering} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Prefix
                        </label>
                        <OrvenInput
                          size="md"
                          value={prefixDraft}
                          onChange={(e) => setPrefixDraft(e.target.value)}
                          placeholder="INV"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Number Pattern
                        </label>
                        <OrvenSelect
                          value={
                            INVOICE_NUMBER_PATTERN_PRESETS.some(
                              (p) => p.value === patternDraft
                            )
                              ? patternDraft
                              : "__custom__"
                          }
                          onChange={(val) => {
                            if (val !== "__custom__") setPatternDraft(val);
                          }}
                          options={[
                            ...INVOICE_NUMBER_PATTERN_PRESETS,
                            ...(INVOICE_NUMBER_PATTERN_PRESETS.some(
                              (p) => p.value === patternDraft
                            )
                              ? []
                              : [
                                  {
                                    value: "__custom__",
                                    label: "Custom Pattern",
                                    sublabel: patternDraft,
                                  },
                                ]),
                          ]}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Sequence Reset
                        </label>
                        <OrvenSelect
                          value={numberingCfg.resetPolicy}
                          onChange={(val) =>
                            updateSettings({
                              invoiceNumbering: {
                                ...numberingCfg,
                                resetPolicy: val as SequenceResetPolicy,
                              },
                            })
                          }
                          options={SEQUENCE_RESET_OPTIONS}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Next Sequence ({nextSeqInfo.scopeKey})
                        </label>
                        <OrvenInput
                          size="md"
                          type="number"
                          min="1"
                          value={nextSeqDraft}
                          onChange={(e) => setNextSeqDraft(e.target.value)}
                          placeholder={String(nextSeqInfo.nextSeq)}
                          className="tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Custom Number Template{" "}
                          <span className="font-normal text-slate-400 dark:text-zinc-500">
                            ({`{PREFIX} {YYYY} {YY} {MM} {CLIENT} {SEQ:4}`})
                          </span>
                        </label>
                        <OrvenInput
                          size="md"
                          value={patternDraft}
                          onChange={(e) => setPatternDraft(e.target.value)}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Linked Invoice Title Format
                        </label>
                        <OrvenSelect
                          value={
                            INVOICE_TITLE_PATTERN_PRESETS.some(
                              (p) => p.value === titlePatternDraft
                            )
                              ? titlePatternDraft
                              : "__custom__"
                          }
                          onChange={(val) => {
                            if (val !== "__custom__") setTitlePatternDraft(val);
                          }}
                          options={[
                            ...INVOICE_TITLE_PATTERN_PRESETS,
                            ...(INVOICE_TITLE_PATTERN_PRESETS.some(
                              (p) => p.value === titlePatternDraft
                            )
                              ? []
                              : [
                                  {
                                    value: "__custom__",
                                    label: "Custom Title Pattern",
                                    sublabel: titlePatternDraft,
                                  },
                                ]),
                          ]}
                        />
                      </div>
                    </div>

                    <OrvenSubpanel className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                          Live Format Preview
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                          {previewInvoiceTitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusPill tone="emerald">
                          <span className="tabular-nums text-xs">
                            {previewInvoiceNum}
                          </span>
                        </StatusPill>
                        <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                          {previewInvoiceNum}.pdf
                        </span>
                      </div>
                    </OrvenSubpanel>
                  </form>
                </SurfaceCard>

                {/* 4. Currency, Payment Terms, Tax & Default Notes */}
                <SurfaceCard className="space-y-3.5">
                  <SectionHeader
                    icon={<Receipt className="w-4 h-4" />}
                    title="Currency, Payment Terms, Tax & Default Notes"
                    description="Automatically pre-filled on new invoices and overridable per client or bill."
                    actions={
                      <ActionButton
                        variant={isDefaultsDirty ? "pearl" : "glass"}
                        size="md"
                        disabled={!isDefaultsDirty}
                        onClick={handleSaveInvoiceDefaults}
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Defaults</span>
                      </ActionButton>
                    }
                  />

                  <form onSubmit={handleSaveInvoiceDefaults} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Default Currency
                        </label>
                        <OrvenSelect
                          value={settings.currencySymbol}
                          onChange={(val) =>
                            updateSettings({ currencySymbol: val })
                          }
                          options={
                            hasCustomCurrency
                              ? [
                                  {
                                    value: settings.currencySymbol,
                                    label: `${settings.currencySymbol} - Custom`,
                                  },
                                  ...CURRENCY_OPTIONS,
                                ]
                              : CURRENCY_OPTIONS
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Default Payment Terms
                        </label>
                        <OrvenSelect
                          value={String(defaultsDraft.paymentTermsDays)}
                          onChange={(val) =>
                            setDefaultsDraft({
                              ...defaultsDraft,
                              paymentTermsDays: Number(val) || 0,
                            })
                          }
                          options={PAYMENT_TERMS_OPTIONS.map((t) => ({
                            value: t.value,
                            label: t.label,
                          }))}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Default Tax Label
                        </label>
                        <OrvenInput
                          size="md"
                          value={defaultsDraft.taxLabel}
                          onChange={(e) =>
                            setDefaultsDraft({
                              ...defaultsDraft,
                              taxLabel: e.target.value,
                            })
                          }
                          placeholder="Tax / GST / VAT"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Default Tax Rate (%)
                        </label>
                        <OrvenInput
                          size="md"
                          type="number"
                          min="0"
                          step="any"
                          value={String(defaultsDraft.taxRate)}
                          onChange={(e) =>
                            setDefaultsDraft({
                              ...defaultsDraft,
                              taxRate: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="0"
                          className="tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Default Payment Instructions
                        </label>
                        <textarea
                          rows={3}
                          value={defaultsDraft.paymentInstructions}
                          onChange={(e) =>
                            setDefaultsDraft({
                              ...defaultsDraft,
                              paymentInstructions: e.target.value,
                            })
                          }
                          placeholder="Bank transfer / IBAN / ACH / SWIFT / UPI / PayPal / Wise instructions..."
                          className="w-full rounded-xl px-3 py-2 text-xs bg-slate-100/90 dark:bg-[#090b10]/90 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 border border-slate-200/80 dark:border-white/[0.08] focus:outline-none focus:border-emerald-500/60 transition-colors resize-y"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                          Default Footer Notes / Terms
                        </label>
                        <textarea
                          rows={3}
                          value={defaultsDraft.footerNotes}
                          onChange={(e) =>
                            setDefaultsDraft({
                              ...defaultsDraft,
                              footerNotes: e.target.value,
                            })
                          }
                          placeholder="Thank you for your business!"
                          className="w-full rounded-xl px-3 py-2 text-xs bg-slate-100/90 dark:bg-[#090b10]/90 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 border border-slate-200/80 dark:border-white/[0.08] focus:outline-none focus:border-emerald-500/60 transition-colors resize-y"
                        />
                      </div>
                    </div>
                  </form>
                </SurfaceCard>
              </motion.div>
            )}

            {settingsSection === "exports" && (
              <motion.div
                key="settings-exports"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: ORVEN_EASE }}
                className="fl-stack"
              >
                <SurfaceCard className="space-y-3">
                  <SectionHeader
                    icon={<FileText className="w-4 h-4" />}
                    title="Export Style & Invoice Branding"
                    description="Choose your HTML/PDF template style, custom header logo, and visible report sections."
                  />

                  <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                    {/* Export Style Row */}
                    <div className="py-3 flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          PDF &amp; HTML Invoice Style
                        </div>
                        <div className="text-xs text-slate-500 dark:text-zinc-400">
                          Switch anytime here or live inside Invoice Preview
                        </div>
                      </div>
                      <div className="w-full sm:w-64 shrink-0">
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
                    </div>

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

                    {/* Report Details Visibility Grid */}
                    <div className="py-3.5 space-y-2.5">
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          Details Shown in Exported Report
                        </div>
                        <div className="text-xs text-slate-500 dark:text-zinc-400">
                          Choose exactly which fields and sections appear in
                          exported HTML &amp; PDF files (also toggleable live
                          inside Preview).
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                        {REPORT_DETAIL_SWITCHES.map((item) => {
                          const checked = Boolean(exportOpts[item.key]);
                          return (
                            <div
                              key={item.key}
                              className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-100/75 dark:bg-white/[0.03] min-w-0"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-900 dark:text-white break-words">
                                  {item.label}
                                </div>
                                <div className="text-[0.6875rem] text-slate-500 dark:text-zinc-400 line-clamp-2 leading-snug">
                                  {item.description}
                                </div>
                              </div>
                              <OrvenSwitch
                                checked={checked}
                                ariaLabel={`Toggle ${item.label}`}
                                onCheckedChange={(val) =>
                                  updateSettings(
                                    {
                                      exportOptions: {
                                        ...exportOpts,
                                        [item.key]: val,
                                      },
                                    },
                                    true
                                  )
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </SurfaceCard>
              </motion.div>
            )}

            {settingsSection === "appearance" && (
              <motion.div
                key="settings-appearance"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: ORVEN_EASE }}
                className="fl-stack"
              >
                {/* Theme, Density & UI Zoom */}
                <SurfaceCard className="space-y-3.5">
                  <SectionHeader
                    icon={<Layout className="w-4 h-4" />}
                    title="Workspace Appearance"
                    description="Personalize your Orven theme, spacing density, and interface zoom."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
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
                        Scale workspace text and controls ({UI_ZOOM_MIN}% to{" "}
                        {UI_ZOOM_MAX}%).{" "}
                        <span className="font-medium text-xs text-slate-600 dark:text-zinc-300">
                          Ctrl++ / Ctrl+- / Ctrl+0
                        </span>{" "}
                        or{" "}
                        <span className="font-medium text-xs text-slate-600 dark:text-zinc-300">
                          Ctrl+Scroll
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <IconActionButton
                        size="md"
                        tooltip="Zoom Out"
                        shortcut="Ctrl+-"
                        disabled={uiScale <= UI_ZOOM_MIN}
                        onClick={zoomOut}
                      >
                        <ZoomOut className="w-4 h-4" />
                      </IconActionButton>

                      <div className="w-32 sm:w-36">
                        <OrvenSelect
                          value={String(uiScale)}
                          onChange={(val) => setUiScaleValue(Number(val))}
                          options={zoomOptions}
                        />
                      </div>

                      <IconActionButton
                        size="md"
                        tooltip="Zoom In"
                        shortcut="Ctrl++"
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
                        tooltip="Reset UI Zoom to 100%"
                        shortcut="Ctrl+0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </ActionButton>
                    </div>
                  </div>
                </SurfaceCard>

                {/* Keyboard Shortcuts */}
                <SurfaceCard className="space-y-3">
                  <SectionHeader
                    icon={<Keyboard className="w-4 h-4" />}
                    title="Keyboard Shortcuts"
                    description="Quick workspace actions available anywhere in WorkBills."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                    {KEYBOARD_SHORTCUTS.map((sc) => (
                      <div
                        key={sc.label}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100/75 dark:bg-white/[0.03] min-w-0"
                      >
                        <span className="text-xs text-slate-700 dark:text-zinc-300 break-words min-w-0">
                          {sc.label}
                        </span>
                        <kbd className="font-sans text-[0.6875rem] font-medium px-1.5 py-0.5 rounded-md bg-white dark:bg-white/[0.07] text-slate-700 dark:text-zinc-200 shrink-0 whitespace-nowrap">
                          {sc.keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </SurfaceCard>
              </motion.div>
            )}

            {settingsSection === "storage" && (
              <motion.div
                key="settings-storage"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: ORVEN_EASE }}
                className="fl-stack"
              >
                {/* Storage Folder & SQLite Database */}
                <SurfaceCard className="space-y-3.5">
                  <SectionHeader
                    icon={<HardDrive className="w-4 h-4" />}
                    title="Storage Folder & SQLite Database"
                    description="Bills, clients, templates, numbering, and business defaults live in a single cloud-sync-safe workbills.db file; UI preferences stay in %APPDATA%."
                    badge={
                      <StatusPill tone="emerald">
                        <Database className="w-3 h-3 mr-1 inline" />
                        SQLite
                        {dbSizeBytes > 0 ? ` (${formatBytes(dbSizeBytes)})` : ""}
                      </StatusPill>
                    }
                  />

                  <form
                    onSubmit={handleApplyFolder}
                    className="flex flex-col sm:flex-row gap-2.5"
                  >
                    <OrvenInput
                      value={folderInput}
                      onChange={(e) =>
                        setFolderInput(
                          e.target.value.replace(/^["']+|["']+$/g, "")
                        )
                      }
                      onClear={() => setFolderInput("")}
                      placeholder={
                        defaultStoragePath || "Default App Data Folder"
                      }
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

                  <OrvenSubpanel className="space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 dark:text-zinc-400">
                      <span className="break-all">
                        Active database:{" "}
                        <span className="font-medium text-slate-700 dark:text-zinc-200">
                          {dbPath ||
                            `${
                              settings.storagePath ||
                              defaultStoragePath ||
                              "Default App Data"
                            }\\workbills.db`}
                        </span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {dbPath && !dbPath.startsWith("Browser") && (
                          <button
                            type="button"
                            onClick={revealDatabaseFile}
                            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Show DB File
                          </button>
                        )}
                        {settings.storagePath && (
                          <button
                            type="button"
                            onClick={() => updateSettings({ storagePath: "" })}
                            className="text-xs font-medium text-slate-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Reset to Default
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[0.6875rem] text-slate-500 dark:text-zinc-400">
                        Portable human-readable backups (exports all bills,
                        clients, templates &amp; business preferences, or
                        imports a backup / legacy bill JSON).
                      </span>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <ActionButton
                          variant="glass"
                          size="sm"
                          onClick={exportJsonBackup}
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export JSON Backup</span>
                        </ActionButton>
                        <ActionButton
                          variant="glass"
                          size="sm"
                          onClick={importJsonBackup}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Import JSON</span>
                        </ActionButton>
                      </div>
                    </div>
                  </OrvenSubpanel>
                </SurfaceCard>

                {/* Software Updates */}
                <SurfaceCard
                  glow={
                    updateStatus === "available" ||
                    updateStatus === "downloaded"
                      ? "emerald"
                      : "none"
                  }
                  className="space-y-3"
                >
                  <SectionHeader
                    icon={<Download className="w-4 h-4" />}
                    title="Software Updates"
                    description={`Installed: v${appVersion} | Last checked: ${formattedLastChecked}`}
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
                          updateStatus === "checking" ||
                          updateStatus === "downloading"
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

                  <OrvenCollapse
                    open={Boolean(
                      updateInfo?.hasUpdate &&
                        (updateStatus === "available" ||
                          updateStatus === "downloading" ||
                          updateStatus === "downloaded")
                    )}
                  >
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
                                  <span className="tabular-nums text-[0.6875rem]">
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
                                    {formattedPublishedAt ? " | " : ""}
                                    <span className="font-medium text-xs text-slate-600 dark:text-zinc-300">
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
                              {updateStatus === "downloaded" &&
                              downloadedPath ? (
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
                                      backendService.openExternalUrl(
                                        updateInfo.releaseUrl
                                      )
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

                          {updateInfo.assets.length > 1 &&
                            updateStatus === "available" && (
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                                <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                                  Download package
                                </span>
                                <div className="w-full sm:w-72">
                                  <OrvenSelect
                                    value={selectedAsset?.name || ""}
                                    onChange={(val) =>
                                      setSelectedAssetName(val)
                                    }
                                    options={updateInfo.assets.map((asset) => ({
                                      value: asset.name,
                                      label: `${getAssetDisplayLabel(asset)}${
                                        asset.size > 0
                                          ? ` (${formatBytes(asset.size)})`
                                          : ""
                                      }`,
                                    }))}
                                  />
                                </div>
                              </div>
                            )}

                          {updateStatus === "downloading" &&
                            downloadProgress && (
                              <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                                <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-zinc-300 tabular-nums">
                                  <span className="truncate font-medium text-xs">
                                    {downloadedAssetName ||
                                      selectedAsset?.name}
                                  </span>
                                  <span className="shrink-0 text-slate-500 dark:text-zinc-400">
                                    {formatBytes(downloadProgress.downloaded)}
                                    {downloadProgress.total > 0
                                      ? ` / ${formatBytes(
                                          downloadProgress.total
                                        )}`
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

                          {updateStatus === "downloaded" && downloadedPath && (
                            <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.06] text-xs text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span className="truncate">
                                Saved to{" "}
                                <span className="font-medium text-xs">
                                  {downloadedPath}
                                </span>
                              </span>
                            </div>
                          )}

                          {releaseHighlights.length > 0 && (
                            <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-1">
                              <div className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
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
                  </OrvenCollapse>

                  <OrvenCollapse open={updateStatus === "up-to-date"}>
                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-100/75 dark:bg-white/[0.03] text-xs text-slate-600 dark:text-zinc-300">
                      <span className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>
                          You&apos;re running the latest release of WorkBills (
                          <span className="font-medium tabular-nums">
                            v{appVersion}
                          </span>
                          ).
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
                  </OrvenCollapse>

                  <OrvenCollapse open={Boolean(updateError)}>
                    {updateError && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
                        <span className="min-w-0">{updateError}</span>
                        <button
                          type="button"
                          onClick={() =>
                            backendService.openExternalUrl(RELEASES_PAGE_URL)
                          }
                          className="font-medium underline cursor-pointer shrink-0"
                        >
                          Open GitHub Releases
                        </button>
                      </div>
                    )}
                  </OrvenCollapse>

                  <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.06] space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          Check for Updates Automatically
                        </div>
                        <div className="text-xs text-slate-500 dark:text-zinc-400">
                          Silently check GitHub Releases on launch, when coming back online, and every 4 hours without interrupting offline work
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

                    <OrvenCollapse open={settings.autoCheckUpdates !== false}>
                      <div className="pt-3 border-t border-slate-200/60 dark:border-white/[0.05] flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white">
                            Download Updates Silently in Background
                          </div>
                          <div className="text-xs text-slate-500 dark:text-zinc-400">
                            Automatically download the recommended Windows installer to Downloads when a new release is found so it&apos;s ready for 1-click install
                          </div>
                        </div>
                        <OrvenSwitch
                          checked={settings.autoDownloadUpdates !== false}
                          ariaLabel="Toggle silent background update downloads"
                          onCheckedChange={(checked) =>
                            updateSettings({ autoDownloadUpdates: checked })
                          }
                        />
                      </div>
                    </OrvenCollapse>
                  </div>
                </SurfaceCard>

                {/* About Card */}
                <SurfaceCard className="!py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
                    <span className="font-semibold text-slate-700 dark:text-zinc-200">
                      WorkBills
                    </span>
                    <span className="font-medium tabular-nums">
                      v{appVersion}
                    </span>
                    <span>|</span>
                    <span>Offline-first Work Billing &amp; Invoicing</span>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-zinc-500">
                    Orven UI | Tauri v2 + React
                  </span>
                </SurfaceCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

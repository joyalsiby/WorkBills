import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Bookmark,
  Building2,
  Clipboard,
  Copy,
  Download,
  FileCode2,
  FileDown,
  FileEdit,
  FolderOpen,
  History,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  RotateCcw,
  Rows3,
  Scissors,
  Search,
  Settings,
  Sun,
  TextSelect,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ORVEN_EASE,
  ORVEN_SPRING,
  ORVEN_SPRING_GENTLE,
} from "./utils/motion";
import { useAppContext } from "./store/AppContext";
import { Bill, computeBillTotal } from "./types";
import { backendService, isTauriRuntime } from "./services/backend";
import { parseYmd } from "./utils/billingDates";
import {
  formatCurrencyAmount,
  getBillCurrencySymbol,
  getEffectiveInvoiceStatus,
  getInvoiceStatusMeta,
} from "./utils/invoiceMeta";
import { BillEditor } from "./components/BillEditor";
import { SettingsPanel } from "./components/SettingsPanel";
import { Dashboard, DashboardTimeRange } from "./components/Dashboard";
import { HistoryView } from "./components/HistoryView";
import { ClientsView } from "./components/ClientsView";
import { TaskTemplatesView } from "./components/TaskTemplatesView";
import { CommandPalette } from "./components/CommandPalette";
import { NewBillModal } from "./components/NewBillModal";
import {
  ActionButton,
  ConfirmModal,
  OrvenContextMenuEntry,
  OrvenTooltip,
  SegmentedTabs,
  StatusPill,
  WorkBillsLogo,
  setNativeInputValue,
  useContextMenu,
} from "./components/ui/OrvenUI";
import { isEditableElement, isModalDialogOpen } from "./hooks/useHotkey";

const TIME_RANGE_OPTIONS: { value: DashboardTimeRange; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
];

function isRevealableFilePath(filePath: string | null | undefined): boolean {
  if (!filePath) return false;
  const trimmed = filePath.trim();
  return (
    trimmed.includes("\\") ||
    trimmed.includes("/") ||
    /^[a-zA-Z]:/.test(trimmed)
  );
}

function splitDisplayPath(filePath: string): {
  folder: string;
  fileName: string;
} {
  const normalized = filePath.trim();
  const sepIdx = Math.max(
    normalized.lastIndexOf("\\"),
    normalized.lastIndexOf("/")
  );
  if (sepIdx < 0) {
    return { folder: "", fileName: normalized };
  }
  const sep = normalized[sepIdx];
  const fileName = normalized.slice(sepIdx + 1);
  const dirPart = normalized.slice(0, sepIdx);
  if (dirPart.length <= 32) {
    return { folder: `${dirPart}${sep}`, fileName };
  }
  const segments = dirPart.split(/[/\\]/).filter(Boolean);
  if (segments.length <= 2) {
    return { folder: `${dirPart}${sep}`, fileName };
  }
  const root = segments[0];
  const parent = segments[segments.length - 1];
  return { folder: `${root}${sep}...${sep}${parent}${sep}`, fileName };
}

export function App() {
  const {
    currentBill,
    settings,
    history,
    activeView,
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
    toggleTheme,
    toggleDensity,
    zoomIn,
    zoomOut,
    resetZoom,
    toggleSidebar,
    requestNavigation,
    setSettingsSection,
    confirmNavigation,
    cancelNavigation,
    refreshHistory,
    duplicateBill,
    deleteBill,
    undoDeleteBill,
    updateStatus,
    updateInfo,
  } = useAppContext();

  const { openContextMenu } = useContextMenu();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [dashboardRange, setDashboardRange] =
    useState<DashboardTimeRange>("30d");

  // Responsive breakpoints:
  // < 768px  -> slide-over sidebar drawer (main gets 100% width)
  // 768..1023px -> compact icon rail by default unless user expands
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  const [isMediumViewport, setIsMediumViewport] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.innerWidth >= 768 && window.innerWidth < 1080
      : false
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mediumExpandedOverride, setMediumExpandedOverride] = useState<
    boolean | null
  >(null);

  useEffect(() => {
    const mqMobile = window.matchMedia("(max-width: 767px)");
    const mqMedium = window.matchMedia(
      "(min-width: 768px) and (max-width: 1079px)"
    );
    const sync = () => {
      const mobile = mqMobile.matches;
      const medium = mqMedium.matches;
      setIsMobileViewport(mobile);
      setIsMediumViewport(medium);
      if (!mobile) {
        setMobileDrawerOpen(false);
      }
      if (!medium) {
        setMediumExpandedOverride(null);
      }
    };
    sync();
    mqMobile.addEventListener("change", sync);
    mqMedium.addEventListener("change", sync);
    return () => {
      mqMobile.removeEventListener("change", sync);
      mqMedium.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [mobileDrawerOpen]);

  const effectiveSidebarCollapsed = isMobileViewport
    ? false
    : isMediumViewport
    ? mediumExpandedOverride !== null
      ? !mediumExpandedOverride
      : true
    : sidebarCollapsed;

  const handleToggleSidebar = () => {
    if (isMobileViewport) {
      setMobileDrawerOpen((prev) => !prev);
      return;
    }
    if (isMediumViewport) {
      setMediumExpandedOverride((prev) =>
        prev === null ? true : !prev
      );
      return;
    }
    toggleSidebar();
  };

  const navigateAndCloseDrawer = (
    target: Parameters<typeof requestNavigation>[0]
  ) => {
    if (isMobileViewport) {
      setMobileDrawerOpen(false);
    }
    requestNavigation(target);
  };

  const requestNavRef = useRef(requestNavigation);
  useEffect(() => {
    requestNavRef.current = requestNavigation;
  }, [requestNavigation]);

  // Listen to native Tauri close request & browser beforeunload for unsaved changes
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    if (isTauriRuntime()) {
      import("@tauri-apps/api/event").then(({ listen }) => {
        listen("window-close-request", () => {
          requestNavRef.current("app-close");
        }).then((fn) => {
          unlisten = fn;
        });
      });
    }
    return () => {
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  // Global WorkBills keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;

      const target = e.target as HTMLElement | null;
      const inEditable = isEditableElement(target);
      const inRichEditor = Boolean(
        target &&
          (target.isContentEditable ||
            target.closest?.('[contenteditable="true"], .ql-editor'))
      );
      const modalOpen = isModalDialogOpen();
      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && key === "k") {
        // Inside Description & Notes (rich text), Ctrl+K is reserved for Insert/Edit Link
        if (inRichEditor) return;
        // If another modal (Task/Client/New Bill/Preview) is open, don't hijack Ctrl+K
        if (modalOpen && !cmdOpen) return;
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (!inEditable && !modalOpen && e.key === "/") {
        e.preventDefault();
        setCmdOpen(true);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        key === "b"
      ) {
        // Never hijack Ctrl+B inside editable inputs/rich-text (Bold) or open modals
        if (inEditable || modalOpen) return;
        e.preventDefault();
        if (window.innerWidth < 768) {
          setMobileDrawerOpen((prev) => !prev);
        } else if (window.innerWidth < 1080) {
          setMediumExpandedOverride((prev) => (prev === null ? true : !prev));
        } else {
          toggleSidebar();
        }
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        !e.altKey &&
        key === "d"
      ) {
        e.preventDefault();
        toggleDensity();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        (e.key === "=" || e.key === "+" || e.code === "Equal" || e.code === "NumpadAdd")
      ) {
        e.preventDefault();
        zoomIn();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        (e.key === "-" || e.key === "_" || e.code === "Minus" || e.code === "NumpadSubtract")
      ) {
        e.preventDefault();
        zoomOut();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        (e.key === "0" || e.code === "Digit0" || e.code === "Numpad0")
      ) {
        e.preventDefault();
        resetZoom();
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.deltaY < 0) {
        zoomIn();
      } else if (e.deltaY > 0) {
        zoomOut();
      }
    };
    window.addEventListener("keydown", handler);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("wheel", onWheel);
    };
  }, [cmdOpen, toggleSidebar, toggleDensity, zoomIn, zoomOut, resetZoom]);

  // Suppress default browser context menu for native desktop feel
  useEffect(() => {
    const onCtx = (e: MouseEvent) => e.preventDefault();
    window.addEventListener("contextmenu", onCtx);
    return () => window.removeEventListener("contextmenu", onCtx);
  }, []);

  const isCompact = density === "compact";
  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const recentBills = history.slice(0, 5);
  const sym = settings.currencySymbol || "$";

  const handleBillExport = async (bill: Bill, format: "html" | "pdf") => {
    try {
      showToast(
        format === "pdf" ? "Generating PDF export..." : "Exporting HTML..."
      );
      const res =
        format === "pdf"
          ? await backendService.exportPdf(bill, settings)
          : await backendService.exportHtml(bill, settings);
      if (!res.canceled) {
        showToast(
          format === "pdf"
            ? `Exported PDF for "${bill.title}"`
            : `Exported HTML for "${bill.title}"`,
          { filePath: res.path }
        );
      }
    } catch {
      showToast(`Failed to export ${format.toUpperCase()}.`);
    }
  };

  const openBillContextMenu = (e: React.MouseEvent, bill: Bill) => {
    const total = computeBillTotal(bill);
    openContextMenu(e, [
      {
        type: "header",
        label: bill.title,
        sublabel: `${sym}${total.toFixed(2)}`,
      },
      {
        id: "bill-open",
        label: "Open in Editor",
        icon: <FileEdit className="w-3.5 h-3.5" />,
        onSelect: () => requestNavigation({ type: "bill", bill }),
      },
      {
        id: "bill-dup",
        label: "Duplicate Bill",
        icon: <Copy className="w-3.5 h-3.5" />,
        onSelect: () => duplicateBill(bill),
      },
      { type: "divider" },
      {
        id: "bill-html",
        label: "Export HTML",
        icon: <FileCode2 className="w-3.5 h-3.5" />,
        onSelect: () => handleBillExport(bill, "html"),
      },
      {
        id: "bill-pdf",
        label: "Export PDF",
        icon: <FileDown className="w-3.5 h-3.5" />,
        onSelect: () => handleBillExport(bill, "pdf"),
      },
      { type: "divider" },
      {
        id: "bill-del",
        label: "Delete Bill",
        icon: <Trash2 className="w-3.5 h-3.5" />,
        danger: true,
        onSelect: () => deleteBill(bill.id),
      },
    ]);
  };

  const handleRootContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const isEditableInput =
      target &&
      ((target.tagName === "INPUT" &&
        ![
          "checkbox",
          "radio",
          "button",
          "submit",
          "reset",
          "file",
          "color",
          "range",
        ].includes((target as HTMLInputElement).type.toLowerCase())) ||
        target.tagName === "TEXTAREA");

    if (isEditableInput) {
      const el = target as HTMLInputElement | HTMLTextAreaElement;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      const hasSel = end > start;
      const isReadOnly = el.readOnly || el.disabled;

      openContextMenu(e, [
        {
          id: "clip-cut",
          label: "Cut",
          icon: <Scissors className="w-3.5 h-3.5" />,
          shortcut: "Ctrl+X",
          disabled: !hasSel || isReadOnly,
          onSelect: async () => {
            const selected = el.value.slice(start, end);
            try {
              await navigator.clipboard.writeText(selected);
            } catch {
              // ignore
            }
            const next = el.value.slice(0, start) + el.value.slice(end);
            setNativeInputValue(el, next);
            el.focus();
            el.setSelectionRange(start, start);
          },
        },
        {
          id: "clip-copy",
          label: "Copy",
          icon: <Copy className="w-3.5 h-3.5" />,
          shortcut: "Ctrl+C",
          disabled: !hasSel,
          onSelect: async () => {
            try {
              await navigator.clipboard.writeText(el.value.slice(start, end));
              showToast("Copied to clipboard.");
            } catch {
              // ignore
            }
          },
        },
        {
          id: "clip-paste",
          label: "Paste",
          icon: <Clipboard className="w-3.5 h-3.5" />,
          shortcut: "Ctrl+V",
          disabled: isReadOnly,
          onSelect: async () => {
            try {
              const clip = await navigator.clipboard.readText();
              const next =
                el.value.slice(0, start) + clip + el.value.slice(end);
              setNativeInputValue(el, next);
              el.focus();
              const caret = start + clip.length;
              el.setSelectionRange(caret, caret);
            } catch {
              showToast("Clipboard paste blocked. Press Ctrl+V.");
            }
          },
        },
        { type: "divider" },
        {
          id: "clip-select-all",
          label: "Select All",
          icon: <TextSelect className="w-3.5 h-3.5" />,
          shortcut: "Ctrl+A",
          disabled: !el.value.length,
          onSelect: () => {
            el.focus();
            el.select();
          },
        },
      ]);
      return;
    }

    const selectedText = window.getSelection()?.toString() || "";
    if (selectedText.trim().length > 0) {
      openContextMenu(e, [
        {
          id: "sel-copy",
          label: "Copy Selected Text",
          icon: <Copy className="w-3.5 h-3.5" />,
          shortcut: "Ctrl+C",
          onSelect: async () => {
            try {
              await navigator.clipboard.writeText(selectedText);
              showToast("Copied selection to clipboard.");
            } catch {
              // ignore
            }
          },
        },
      ]);
      return;
    }

    const entries: OrvenContextMenuEntry[] = [
      {
        id: "ws-new-bill",
        label: "New Bill",
        icon: <Plus className="w-3.5 h-3.5" />,
        onSelect: () => requestNavigation("new-bill"),
      },
      {
        id: "ws-cmd",
        label: "Command Palette",
        icon: <Search className="w-3.5 h-3.5" />,
        shortcut: "Ctrl+K",
        onSelect: () => setCmdOpen(true),
      },
      { type: "divider" },
      {
        id: "ws-view",
        label: "View",
        icon: <Rows3 className="w-3.5 h-3.5" />,
        children: [
          {
            id: "ws-sidebar",
            label: effectiveSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar",
            icon: effectiveSidebarCollapsed ? (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5" />
            ),
            shortcut: "Ctrl+B",
            onSelect: handleToggleSidebar,
          },
          {
            id: "ws-density",
            label: isCompact ? "Comfortable Density" : "Compact Density",
            icon: <Rows3 className="w-3.5 h-3.5" />,
            shortcut: "Ctrl+Shift+D",
            onSelect: toggleDensity,
          },
          {
            id: "ws-theme",
            label: theme === "dark" ? "Light Theme" : "Dark Theme",
            icon:
              theme === "dark" ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              ),
            onSelect: toggleTheme,
          },
          {
            id: "ws-zoom-in",
            label: `Zoom In (${uiScale}%)`,
            icon: <ZoomIn className="w-3.5 h-3.5" />,
            shortcut: "Ctrl++",
            onSelect: zoomIn,
          },
          {
            id: "ws-zoom-out",
            label: "Zoom Out",
            icon: <ZoomOut className="w-3.5 h-3.5" />,
            shortcut: "Ctrl+-",
            onSelect: zoomOut,
          },
          {
            id: "ws-zoom-reset",
            label: "Reset Zoom (100%)",
            icon: <RotateCcw className="w-3.5 h-3.5" />,
            shortcut: "Ctrl+0",
            disabled: uiScale === 100,
            onSelect: resetZoom,
          },
        ],
      },
      {
        id: "ws-sync",
        label: "Reload Bills from Disk",
        icon: <RefreshCw className="w-3.5 h-3.5" />,
        onSelect: async () => {
          await refreshHistory();
          showToast("Reloaded bills from storage folder.");
        },
      },
    ];
    openContextMenu(e, entries);
  };

  const navSections: {
    title: string;
    items: {
      id: "dashboard" | "editor" | "history" | "clients" | "templates" | "settings";
      label: string;
      icon: React.ReactNode;
      badge?: string | number;
      hidden?: boolean;
      onClick: () => void;
    }[];
  }[] = [
    {
      title: "Workspace",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          icon: <LayoutDashboard className="w-4 h-4" />,
          onClick: () => requestNavigation("dashboard"),
        },
        {
          id: "editor",
          label: "Active Bill",
          icon: <FileEdit className="w-4 h-4" />,
          badge: hasUnsavedChanges ? "Unsaved" : currentBill ? "Open" : undefined,
          hidden: !currentBill,
          onClick: () => {
            if (currentBill) requestNavigation({ type: "bill", bill: currentBill });
          },
        },
        {
          id: "history",
          label: "Billing History",
          icon: <History className="w-4 h-4" />,
          badge: history.length || undefined,
          onClick: () => requestNavigation("history"),
        },
      ],
    },
    {
      title: "Library",
      items: [
        {
          id: "clients",
          label: "Clients",
          icon: <Building2 className="w-4 h-4" />,
          badge: (settings.clients || []).length || undefined,
          onClick: () => requestNavigation("clients"),
        },
        {
          id: "templates",
          label: "Task Templates",
          icon: <Bookmark className="w-4 h-4" />,
          badge: (settings.taskTemplates || []).length || undefined,
          onClick: () => requestNavigation("templates"),
        },
      ],
    },
    {
      title: "System",
      items: [
        {
          id: "settings",
          label: "Settings",
          icon: <Settings className="w-4 h-4" />,
          badge:
            updateStatus === "downloaded"
              ? "Ready"
              : updateStatus === "available" || updateStatus === "downloading"
              ? "Update"
              : undefined,
          onClick: () => requestNavigation("settings"),
        },
      ],
    },
  ];

  const allNavItems = navSections.flatMap((s) => s.items);

  const headerTitle =
    activeView === "editor" && currentBill
      ? currentBill.title || "Untitled Bill"
      : allNavItems.find((n) => n.id === activeView)?.label || "Dashboard";

  return (
    <div
      onContextMenu={handleRootContextMenu}
      className={`h-screen overflow-hidden flex bg-[#f7f8fa] dark:bg-[#050608] text-slate-900 dark:text-[#f1f3f7] ${
        isCompact ? "app-density-compact" : "app-density-comfortable"
      }`}
    >
      {/* Mobile/Narrow Slide-Over Backdrop */}
      <AnimatePresence>
        {isMobileViewport && mobileDrawerOpen && (
          <motion.div
            key="mobile-drawer-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      {/* Edge-to-Edge Native Desktop Sidebar (Overlay Drawer on < 768px) */}
      <aside
        className={`${
          isMobileViewport
            ? `fixed inset-y-0 left-0 z-40 w-[min(17.5rem,85vw)] p-3.5 shadow-2xl transform transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                mobileDrawerOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
              }`
            : effectiveSidebarCollapsed
            ? isCompact
              ? "w-16 p-2"
              : "w-[4.5rem] p-2.5"
            : isCompact
            ? "w-56 max-w-[30vw] p-3"
            : "w-64 max-w-[30vw] p-3.5"
        } shrink-0 h-full overflow-y-auto overflow-x-hidden border-r border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#090a0e] flex flex-col justify-between gap-3 transition-[width,padding] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]`}
      >
        <div className="space-y-3.5 min-h-0 flex flex-col">
          {/* Top Brand Lockup */}
          {effectiveSidebarCollapsed ? (
            <div className="flex flex-col items-center pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06]">
              <OrvenTooltip
                content="WorkBills Dashboard"
                shortcut="Ctrl+B"
                side="right"
              >
                <button
                  type="button"
                  onClick={() => navigateAndCloseDrawer("dashboard")}
                  aria-label="WorkBills Dashboard"
                  className="w-11 h-11 rounded-2xl bg-emerald-500/[0.08] dark:bg-emerald-400/[0.07] hover:bg-emerald-500/[0.14] dark:hover:bg-emerald-400/[0.12] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <WorkBillsLogo
                    size={34}
                    className="drop-shadow-[0_4px_12px_rgba(16,185,129,0.28)]"
                  />
                </button>
              </OrvenTooltip>
            </div>
          ) : (
            <div className="pb-3 border-b border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-1">
              <OrvenTooltip content="Go to Dashboard" side="right">
                <button
                  type="button"
                  onClick={() => navigateAndCloseDrawer("dashboard")}
                  className="flex-1 min-w-0 group flex items-center gap-3 px-1.5 py-1 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.035] transition-colors text-left cursor-pointer"
                >
                  <div className="relative shrink-0 flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-emerald-400/20 blur-md opacity-65 group-hover:opacity-95 transition-opacity"
                    />
                    <WorkBillsLogo
                      size={38}
                      className="relative drop-shadow-[0_4px_10px_rgba(16,185,129,0.22)]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 leading-none">
                      <span className="text-[1.125rem] font-bold tracking-[-0.025em] text-slate-900 dark:text-white truncate">
                        Work
                        <span className="bg-gradient-to-r from-emerald-600 to-cyan-600 dark:from-emerald-300 dark:to-cyan-300 bg-clip-text text-transparent">
                          Bills
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 text-[0.6875rem] font-medium text-slate-500 dark:text-zinc-400 truncate">
                      Work Billing &amp; Invoicing
                    </div>
                  </div>
                </button>
              </OrvenTooltip>
              {isMobileViewport && (
                <OrvenTooltip content="Close sidebar" shortcut="Esc" side="right">
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close sidebar"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </OrvenTooltip>
              )}
            </div>
          )}

          {/* Primary Grouped Navigation Links */}
          <nav className={effectiveSidebarCollapsed ? "space-y-1.5" : "space-y-3"}>
            {navSections.map((section, sectionIdx) => {
              const visibleItems = section.items.filter((item) => !item.hidden);
              if (visibleItems.length === 0) return null;

              return (
                <div
                  key={section.title}
                  className={
                    effectiveSidebarCollapsed && sectionIdx > 0
                      ? "pt-1.5 border-t border-slate-200/70 dark:border-white/[0.06] space-y-0.5"
                      : "space-y-0.5"
                  }
                >
                  {!effectiveSidebarCollapsed && (
                    <div className="px-2 pb-1 text-[0.6875rem] font-semibold text-slate-400 dark:text-zinc-500">
                      {section.title}
                    </div>
                  )}
                  {visibleItems.map((item) => {
                    const active = activeView === item.id;
                    const btn = (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (isMobileViewport) setMobileDrawerOpen(false);
                          item.onClick();
                        }}
                        aria-label={item.label}
                        className={`w-full relative flex items-center cursor-pointer ${
                          effectiveSidebarCollapsed
                            ? "justify-center p-2.5"
                            : `justify-between ${
                                isCompact
                                  ? "px-2.5 py-2 text-xs"
                                  : "px-3 py-2 text-[0.8125rem]"
                              }`
                        } rounded-xl font-medium transition-colors duration-150 ${
                          active
                            ? "text-white font-semibold"
                            : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.035] hover:text-slate-900 dark:hover:text-zinc-200"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="orven-sidebar-nav-active"
                            transition={ORVEN_SPRING}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl bg-slate-900 dark:bg-white/[0.075]"
                          />
                        )}
                        <span
                          className={`relative z-10 flex items-center ${
                            effectiveSidebarCollapsed
                              ? "justify-center"
                              : "gap-2.5 truncate"
                          }`}
                        >
                          <span
                            className={`transition-colors duration-150 ${
                              active
                                ? "text-emerald-400"
                                : "text-slate-400 dark:text-zinc-500"
                            }`}
                          >
                            {item.icon}
                          </span>
                          {!effectiveSidebarCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>

                        {!effectiveSidebarCollapsed && item.badge !== undefined && (
                          <span
                            className={`relative z-10 px-1.5 py-0.5 rounded-md text-[0.625rem] tabular-nums font-medium transition-colors ${
                              item.badge === "Unsaved"
                                ? "bg-amber-500/15 text-amber-500 dark:text-amber-300 font-semibold"
                                : item.badge === "Open" ||
                                  item.badge === "Update" ||
                                  item.badge === "Ready"
                                ? "bg-emerald-500/15 text-emerald-500 dark:text-emerald-300 font-semibold"
                                : active
                                ? "bg-white/15 text-white"
                                : "bg-slate-200/70 dark:bg-white/[0.05] text-slate-500 dark:text-zinc-400"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}

                        {effectiveSidebarCollapsed && item.badge !== undefined && (
                          <span
                            className={`absolute z-10 top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                              item.badge === "Unsaved"
                                ? "bg-amber-400"
                                : "bg-emerald-400"
                            }`}
                          />
                        )}
                      </button>
                    );

                    return effectiveSidebarCollapsed ? (
                      <OrvenTooltip
                        key={item.id}
                        side="right"
                        content={`${item.label}${
                          item.badge !== undefined ? ` (${item.badge})` : ""
                        }`}
                      >
                        {btn}
                      </OrvenTooltip>
                    ) : (
                      btn
                    );
                  })}
                </div>
              );
            })}
          </nav>

          {/* Recent Bills Quick-Access */}
          {!effectiveSidebarCollapsed && (
            <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-1.5">
              <div className="flex items-center justify-between px-1.5">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  Recent Bills
                </span>
                <OrvenTooltip content="Create New Bill" side="right">
                  <button
                    type="button"
                    onClick={() => navigateAndCloseDrawer("new-bill")}
                    aria-label="Create New Bill"
                    className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </OrvenTooltip>
              </div>

              {recentBills.length === 0 ? (
                <p className="px-2 py-2 text-xs text-slate-400 dark:text-zinc-500">
                  No saved bills yet.
                </p>
              ) : (
                <div className="space-y-1">
                  {recentBills.map((bill) => {
                    const isActive =
                      activeView === "editor" && currentBill?.id === bill.id;
                    const billTotal = computeBillTotal(bill);
                    const billSym = getBillCurrencySymbol(bill, settings);
                    const effStatus = getEffectiveInvoiceStatus(bill);
                    const statusMeta = getInvoiceStatusMeta(effStatus);
                    const { year, month, day } = parseYmd(bill.date);
                    const currentYear = new Date().getFullYear();
                    const compactDate = new Date(
                      year,
                      month,
                      day
                    ).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      ...(year !== currentYear ? { year: "2-digit" } : {}),
                    });
                    const compactAmount =
                      Math.abs(billTotal - Math.round(billTotal)) < 0.005
                        ? `${billSym}${Math.round(billTotal).toLocaleString("en-US")}`
                        : formatCurrencyAmount(billTotal, billSym);

                    const dotClass =
                      isActive && hasUnsavedChanges
                        ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.65)]"
                        : effStatus === "paid"
                        ? "bg-emerald-500 dark:bg-emerald-400"
                        : effStatus === "sent"
                        ? "bg-sky-500 dark:bg-sky-400"
                        : effStatus === "overdue"
                        ? "bg-rose-500 dark:bg-rose-400"
                        : effStatus === "void"
                        ? "bg-amber-500 dark:bg-amber-400"
                        : "bg-slate-400/80 dark:bg-zinc-500";

                    const primaryLabel = bill.invoiceNumber || bill.title;
                    const secondaryLabel = bill.client?.name
                      ? `${compactDate}, ${bill.client.name}`
                      : `${compactDate}, ${bill.tasks.length} ${
                          bill.tasks.length === 1 ? "task" : "tasks"
                        }`;

                    return (
                      <button
                        key={bill.id}
                        type="button"
                        onClick={() =>
                          navigateAndCloseDrawer({ type: "bill", bill })
                        }
                        onContextMenu={(e) => openBillContextMenu(e, bill)}
                        title={`${bill.title} (${statusMeta.label}) - ${formatCurrencyAmount(
                          billTotal,
                          billSym
                        )}`}
                        className={`w-full relative group flex flex-col gap-0.5 px-2.5 ${
                          isCompact ? "py-1.5" : "py-2"
                        } rounded-xl text-left transition-colors duration-150 cursor-pointer ${
                          isActive
                            ? "text-white"
                            : "text-slate-600 dark:text-zinc-300 hover:bg-slate-100/90 dark:hover:bg-white/[0.045]"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="orven-sidebar-recent-active"
                            transition={ORVEN_SPRING}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl bg-slate-900 dark:bg-white/[0.075]"
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              aria-label={statusMeta.label}
                              className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${dotClass}`}
                            />
                            <span
                              className={`truncate text-xs font-medium tabular-nums leading-tight ${
                                isActive
                                  ? "text-white font-semibold"
                                  : "text-slate-800 dark:text-zinc-200 group-hover:text-slate-950 dark:group-hover:text-white"
                              }`}
                            >
                              {primaryLabel}
                            </span>
                          </span>
                          <span
                            className={`text-xs font-semibold tabular-nums shrink-0 ${
                              isActive
                                ? "text-emerald-400 dark:text-emerald-300"
                                : "text-slate-700 dark:text-zinc-300"
                            }`}
                          >
                            {compactAmount}
                          </span>
                        </div>
                        <div className="relative z-10 pl-3.5 flex items-center justify-between gap-2 min-w-0">
                          <span
                            className={`text-[0.6875rem] leading-tight truncate tabular-nums ${
                              isActive
                                ? "text-slate-300 dark:text-zinc-400"
                                : "text-slate-400 dark:text-zinc-500 group-hover:text-slate-500 dark:group-hover:text-zinc-400"
                            }`}
                          >
                            {secondaryLabel}
                          </span>
                          {effStatus !== "paid" && effStatus !== "draft" && (
                            <span
                              className={`text-[0.6875rem] font-medium shrink-0 ${
                                effStatus === "overdue"
                                  ? "text-rose-500 dark:text-rose-400"
                                  : effStatus === "sent"
                                  ? "text-sky-600 dark:text-sky-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}
                            >
                              {statusMeta.label}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom-Left Orven Spotlight Card */}
        <div>
          {effectiveSidebarCollapsed ? (
            <div className="orven-spotlight-card rounded-2xl p-2 flex flex-col items-center gap-1.5">
              <OrvenTooltip content="Create New Bill" side="right">
                <button
                  type="button"
                  onClick={() => navigateAndCloseDrawer("new-bill")}
                  aria-label="Create New Bill"
                  className="w-8 h-8 rounded-xl orven-btn-pearl flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </OrvenTooltip>
            </div>
          ) : (
            <div className="orven-spotlight-card rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <FileEdit className="w-4 h-4" />
                </div>
                <div className="min-w-0 text-left">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    Quick Billing
                  </div>
                  <div className="text-[0.6875rem] text-slate-500 dark:text-zinc-400 truncate tabular-nums">
                    {history.length} {history.length === 1 ? "bill" : "bills"}{" "}
                    archived
                  </div>
                </div>
              </div>
              <ActionButton
                variant="pearl"
                size="sm"
                onClick={() => navigateAndCloseDrawer("new-bill")}
                className="w-full h-8"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Bill</span>
              </ActionButton>
            </div>
          )}
        </div>
      </aside>

      {/* Edge-to-Edge Main Content Canvas */}
      <div className="flex-1 h-full flex flex-col min-w-0 bg-[#f7f8fa] dark:bg-[#050608] overflow-hidden">
        {/* Responsive Top Workspace Header */}
        <header
          className={`${
            isCompact
              ? "min-h-[3.1rem] px-3 sm:px-4 py-1.5"
              : "min-h-[3.5rem] px-3 sm:px-5 py-2"
          } shrink-0 border-b border-slate-200/80 dark:border-white/[0.055] flex items-center justify-between gap-2 sm:gap-3 z-20 backdrop-blur-md bg-white/90 dark:bg-[#08090d]/90`}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <OrvenTooltip
              content={
                isMobileViewport
                  ? mobileDrawerOpen
                    ? "Close navigation drawer"
                    : "Open navigation drawer"
                  : effectiveSidebarCollapsed
                  ? "Expand sidebar"
                  : "Collapse sidebar"
              }
              shortcut="Ctrl+B"
              side="bottom"
            >
              <button
                type="button"
                onClick={handleToggleSidebar}
                aria-label={
                  effectiveSidebarCollapsed || (isMobileViewport && !mobileDrawerOpen)
                    ? "Open Sidebar"
                    : "Close Sidebar"
                }
                className="w-8 h-8 -ml-1 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              >
                {effectiveSidebarCollapsed || (isMobileViewport && !mobileDrawerOpen) ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </OrvenTooltip>
            <span
              aria-hidden="true"
              className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-white/[0.08] shrink-0"
            />
            <h1
              title={headerTitle}
              className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-white truncate min-w-0"
            >
              {headerTitle}
            </h1>
            <span className="hidden 2xl:inline text-xs text-slate-400 dark:text-zinc-500 whitespace-nowrap shrink-0">
              {todayFormatted}
            </span>

            {activeView === "editor" && hasUnsavedChanges ? (
              <StatusPill tone="amber" dot>
                Unsaved
              </StatusPill>
            ) : (
              <OrvenTooltip
                content="Reload bills & settings from storage folder"
                side="bottom"
              >
                <button
                  type="button"
                  onClick={async () => {
                    await refreshHistory();
                    showToast("Reloaded bills from storage.");
                  }}
                  className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[0.6875rem] font-medium whitespace-nowrap tabular-nums bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] text-slate-600 dark:text-zinc-300 cursor-pointer transition-colors shrink-0"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {history.length} {history.length === 1 ? "bill" : "bills"}
                </button>
              </OrvenTooltip>
            )}
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            {updateStatus === "downloaded" && (
              <OrvenTooltip
                content={
                  updateInfo
                    ? `WorkBills v${updateInfo.latestVersion} downloaded — click to review & install`
                    : "Update downloaded — click to review & install"
                }
                side="bottom"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSettingsSection("storage");
                    requestNavigation("settings");
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:bg-emerald-400/15 dark:hover:bg-emerald-400/25 dark:text-emerald-300 transition-colors cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Update Ready</span>
                </button>
              </OrvenTooltip>
            )}

            {activeView === "dashboard" && (
              <div className="hidden lg:block">
                <SegmentedTabs
                  size="xs"
                  value={dashboardRange}
                  onChange={setDashboardRange}
                  options={TIME_RANGE_OPTIONS}
                  ariaLabel="Select dashboard time period"
                />
              </div>
            )}

            <OrvenTooltip
              content="Open Command Palette (search bills, tasks & actions)"
              shortcut="Ctrl+K"
              side="bottom"
            >
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                aria-label="Open Command Palette"
                className="h-8 px-2 sm:px-2.5 rounded-lg inline-flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 bg-[#eff2f6] hover:bg-[#e4e9f0] dark:bg-white/[0.055] dark:hover:bg-white/[0.095] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Command</span>
                <kbd className="hidden sm:inline text-[0.6875rem] font-sans font-medium text-slate-400 dark:text-zinc-500">
                  Ctrl+K
                </kbd>
              </button>
            </OrvenTooltip>

            <ActionButton
              variant="glass"
              size="sm"
              onClick={toggleTheme}
              tooltip={
                theme === "dark"
                  ? "Switch to Alabaster Light theme"
                  : "Switch to Orven Obsidian Dark theme"
              }
              tooltipSide="bottom"
              aria-label="Toggle Dark / Light Theme"
              className="h-8 w-8 !p-0"
            >
              {theme === "dark" ? (
                <Sun className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 shrink-0 text-slate-700 dark:text-zinc-300" />
              )}
            </ActionButton>

            {activeView !== "editor" && (
              <ActionButton
                variant="pearl"
                size="sm"
                className="h-8"
                tooltip="Create a new invoice or work bill"
                tooltipSide="bottom"
                onClick={() => requestNavigation("new-bill")}
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Bill</span>
              </ActionButton>
            )}
          </div>
        </header>

        {/* Compact / Tablet Dashboard Time Range Bar (shown below lg when on Dashboard) */}
        {activeView === "dashboard" && (
          <div className="lg:hidden px-3 py-2 border-b border-slate-200/70 dark:border-white/[0.05] bg-white/70 dark:bg-[#08090d]/70 flex justify-center">
            <SegmentedTabs
              size="xs"
              value={dashboardRange}
              onChange={setDashboardRange}
              options={TIME_RANGE_OPTIONS}
              ariaLabel="Select dashboard time period"
            />
          </div>
        )}

        {/* Scrollable Workspace Body */}
        <main
          className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden ${
            isCompact ? "p-2.5 sm:p-4" : "p-3 sm:p-5"
          } fl-stack`}
        >
          <div className="w-full max-w-[1440px] mx-auto pb-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={
                  activeView === "editor" && currentBill
                    ? `editor-${currentBill.id}`
                    : activeView
                }
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: ORVEN_EASE }}
                className="fl-stack"
              >
                {activeView === "dashboard" && (
                  <Dashboard
                    timeRange={dashboardRange}
                    onChangeTimeRange={setDashboardRange}
                  />
                )}
                {activeView === "editor" && currentBill && <BillEditor />}
                {activeView === "history" && (
                  <HistoryView onOpenBillContextMenu={openBillContextMenu} />
                )}
                {activeView === "clients" && <ClientsView />}
                {activeView === "templates" && <TaskTemplatesView />}
                {activeView === "settings" && <SettingsPanel />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onToggleSidebar={handleToggleSidebar}
      />

      {/* New Bill Modal (pre-filled from Billing Schedule settings) */}
      <NewBillModal />

      {/* Unsaved Changes Confirmation Modal */}
      <ConfirmModal
        open={Boolean(pendingNavigation)}
        title="Unsaved Changes"
        description="You have unsaved changes in your current bill. If you leave now, those changes will be lost. Discard them?"
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
        tone="danger"
        onConfirm={confirmNavigation}
        onCancel={cancelNavigation}
      />

      {/* Orven Floating Toast Notification with Undo & Clickable Export Path Support */}
      <AnimatePresence>
        {(deletedUndoBill || toastMessage) && (
          <motion.div
            key="orven-toast-banner"
            role="status"
            aria-live="polite"
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={ORVEN_SPRING_GENTLE}
            onMouseEnter={pauseToastTimer}
            onMouseLeave={resumeToastTimer}
            className="fixed bottom-5 right-5 z-[10010] flex items-center gap-3 max-w-[min(34rem,calc(100vw-2.5rem))] pl-4 pr-2 py-2.5 rounded-2xl orven-card text-sm font-medium shadow-2xl border border-slate-200/80 dark:border-white/[0.08]"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="min-w-0 break-words text-slate-800 dark:text-zinc-100 leading-snug">
                {deletedUndoBill
                  ? `Deleted "${deletedUndoBill.title}"`
                  : toastMessage}
              </div>

              {!deletedUndoBill && toastFilePath && (() => {
                const canReveal = isRevealableFilePath(toastFilePath);
                const { folder, fileName } = splitDisplayPath(toastFilePath);
                if (canReveal) {
                  return (
                    <OrvenTooltip
                      content={`Show in File Explorer: ${toastFilePath}`}
                      side="top"
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await backendService.revealInFolder(toastFilePath);
                          } catch {
                            showToast("Could not open exported file location.");
                          }
                        }}
                        className="group/loc max-w-full inline-flex items-center gap-1.5 px-2 py-1 -ml-1 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/[0.09] hover:bg-emerald-500/[0.17] transition-colors cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                        <span className="min-w-0 flex items-center truncate tabular-nums">
                          {folder && (
                            <span className="truncate opacity-75">
                              {folder}
                            </span>
                          )}
                          <span className="shrink-0 font-semibold group-hover/loc:underline underline-offset-2">
                            {fileName}
                          </span>
                        </span>
                        <ArrowUpRight className="w-3 h-3 shrink-0 opacity-75 transition-transform duration-150 group-hover/loc:translate-x-0.5 group-hover/loc:-translate-y-0.5" />
                      </button>
                    </OrvenTooltip>
                  );
                }
                return (
                  <div className="text-xs text-slate-500 dark:text-zinc-400 truncate tabular-nums">
                    Saved as {fileName}
                  </div>
                );
              })()}
            </div>

            {deletedUndoBill ? (
              <ActionButton variant="pearl" size="sm" onClick={undoDeleteBill}>
                <Undo2 className="w-3.5 h-3.5" />
                Undo
              </ActionButton>
            ) : toastAction ? (
              <ActionButton
                variant="pearl"
                size="sm"
                onClick={() => {
                  const fn = toastAction.onClick;
                  dismissToast();
                  fn();
                }}
              >
                {toastAction.label}
              </ActionButton>
            ) : null}
            <button
              type="button"
              onClick={dismissToast}
              title="Dismiss"
              aria-label="Dismiss notification"
              className="shrink-0 self-start w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;

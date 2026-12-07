import React, { useEffect, useRef, useState } from "react";
import {
  Clipboard,
  Copy,
  FileCode2,
  FileDown,
  FileEdit,
  FileText,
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
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useAppContext } from "./store/AppContext";
import { Bill, computeBillTotal } from "./types";
import { backendService, isTauriRuntime } from "./services/backend";
import { BillEditor } from "./components/BillEditor";
import { SettingsPanel } from "./components/SettingsPanel";
import { Dashboard, DashboardTimeRange } from "./components/Dashboard";
import { HistoryView } from "./components/HistoryView";
import { CommandPalette } from "./components/CommandPalette";
import {
  ActionButton,
  ConfirmModal,
  OrvenContextMenuEntry,
  SegmentedTabs,
  StatusPill,
  WorkBillsLogo,
  setNativeInputValue,
  useContextMenu,
} from "./components/ui/OrvenUI";

const TIME_RANGE_OPTIONS: { value: DashboardTimeRange; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
];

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
    deletedUndoBill,
    showToast,
    dismissToast,
    toggleTheme,
    toggleDensity,
    zoomIn,
    zoomOut,
    resetZoom,
    toggleSidebar,
    requestNavigation,
    confirmNavigation,
    cancelNavigation,
    refreshHistory,
    duplicateBill,
    deleteBill,
    undoDeleteBill,
    updateStatus,
  } = useAppContext();

  const { openContextMenu } = useContextMenu();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [dashboardRange, setDashboardRange] =
    useState<DashboardTimeRange>("30d");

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

  // Global keyboard shortcuts matching FlowLedger
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (!inEditable && e.key === "/") {
        e.preventDefault();
        setCmdOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleSidebar();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "d"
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
  }, [toggleSidebar, toggleDensity, zoomIn, zoomOut, resetZoom]);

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
            : `Exported HTML for "${bill.title}"`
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
              showToast("Clipboard paste blocked — press Ctrl+V.");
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
        label: "New Weekly Bill",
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
            label: sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar",
            icon: sidebarCollapsed ? (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5" />
            ),
            shortcut: "Ctrl+B",
            onSelect: toggleSidebar,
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

  const navItems: {
    id: "dashboard" | "editor" | "history" | "settings";
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    hidden?: boolean;
    onClick: () => void;
  }[] = [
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
  ];

  const headerTitle =
    activeView === "editor" && currentBill
      ? currentBill.title || "Untitled Bill"
      : navItems.find((n) => n.id === activeView)?.label || "Dashboard";

  return (
    <div
      onContextMenu={handleRootContextMenu}
      className={`h-screen overflow-hidden flex bg-[#f7f8fa] dark:bg-[#050608] text-slate-900 dark:text-[#f1f3f7] ${
        isCompact ? "app-density-compact" : "app-density-comfortable"
      }`}
    >
      {/* Edge-to-Edge Native Desktop Sidebar */}
      <aside
        className={`${
          sidebarCollapsed
            ? isCompact
              ? "w-16 p-2"
              : "w-[4.5rem] p-2.5"
            : isCompact
            ? "w-56 p-3"
            : "w-64 p-3.5"
        } shrink-0 h-full overflow-y-auto overflow-x-hidden border-r border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#090a0e] flex flex-col justify-between gap-3 transition-all duration-200`}
      >
        <div className="space-y-3.5 min-h-0 flex flex-col">
          {/* Top Brand Lockup */}
          {sidebarCollapsed ? (
            <div className="flex flex-col items-center pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => requestNavigation("dashboard")}
                title="WorkBills — Dashboard (Ctrl+B to expand sidebar)"
                className="w-11 h-11 rounded-2xl bg-emerald-500/[0.08] dark:bg-emerald-400/[0.07] hover:bg-emerald-500/[0.14] dark:hover:bg-emerald-400/[0.12] flex items-center justify-center cursor-pointer transition-colors"
              >
                <WorkBillsLogo
                  size={34}
                  className="drop-shadow-[0_4px_12px_rgba(16,185,129,0.28)]"
                />
              </button>
            </div>
          ) : (
            <div className="pb-3 border-b border-slate-200/70 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => requestNavigation("dashboard")}
                title="WorkBills — Go to Dashboard"
                className="w-full group flex items-center gap-3 px-1.5 py-1 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.035] transition-colors text-left cursor-pointer"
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
                    <span className="text-[18px] font-bold tracking-[-0.025em] text-slate-900 dark:text-white truncate">
                      Work
                      <span className="bg-gradient-to-r from-emerald-600 to-cyan-600 dark:from-emerald-300 dark:to-cyan-300 bg-clip-text text-transparent">
                        Bills
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
                    Work Billing &amp; Invoicing
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Primary Navigation Links */}
          <nav className="space-y-0.5">
            {navItems
              .filter((item) => !item.hidden)
              .map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    title={
                      sidebarCollapsed
                        ? `${item.label}${
                            item.badge !== undefined ? ` (${item.badge})` : ""
                          }`
                        : undefined
                    }
                    className={`w-full relative flex items-center cursor-pointer ${
                      sidebarCollapsed
                        ? "justify-center p-2.5"
                        : `justify-between ${
                            isCompact
                              ? "px-2.5 py-2 text-xs"
                              : "px-3 py-2 text-[13px]"
                          }`
                    } rounded-xl font-medium transition-all ${
                      active
                        ? "bg-slate-900 text-white dark:bg-white/[0.075] dark:text-white font-semibold"
                        : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.035] hover:text-slate-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    <span
                      className={`flex items-center ${
                        sidebarCollapsed ? "justify-center" : "gap-2.5 truncate"
                      }`}
                    >
                      <span
                        className={
                          active
                            ? "text-emerald-400"
                            : "text-slate-400 dark:text-zinc-500"
                        }
                      >
                        {item.icon}
                      </span>
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>

                    {!sidebarCollapsed && item.badge !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums font-medium ${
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

                    {sidebarCollapsed && item.badge !== undefined && (
                      <span
                        className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                          item.badge === "Unsaved"
                            ? "bg-amber-400"
                            : "bg-emerald-400"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
          </nav>

          {/* Recent Bills Quick-Access */}
          {!sidebarCollapsed && (
            <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-1.5">
              <div className="flex items-center justify-between px-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Recent Bills
                </span>
                <button
                  type="button"
                  onClick={() => requestNavigation("new-bill")}
                  title="Create New Weekly Bill"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {recentBills.length === 0 ? (
                <p className="px-2 py-2 text-xs text-slate-400 dark:text-zinc-500">
                  No saved bills yet.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {recentBills.map((bill) => {
                    const isActive =
                      activeView === "editor" && currentBill?.id === bill.id;
                    const billTotal = computeBillTotal(bill);
                    return (
                      <button
                        key={bill.id}
                        type="button"
                        onClick={() =>
                          requestNavigation({ type: "bill", bill })
                        }
                        onContextMenu={(e) => openBillContextMenu(e, bill)}
                        className={`w-full group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                          isActive
                            ? "bg-slate-200/80 dark:bg-white/[0.08] text-slate-900 dark:text-white font-medium"
                            : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-zinc-200"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive && hasUnsavedChanges
                                ? "text-amber-400"
                                : isActive
                                ? "text-emerald-500 dark:text-emerald-400"
                                : "text-slate-400 dark:text-zinc-500"
                            }`}
                          />
                          <span className="truncate">{bill.title}</span>
                        </span>
                        <span className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500 shrink-0">
                          {sym}
                          {billTotal.toFixed(0)}
                        </span>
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
          {sidebarCollapsed ? (
            <div className="orven-spotlight-card rounded-2xl p-2 flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => requestNavigation("new-bill")}
                title="Create New Weekly Bill"
                className="w-8 h-8 rounded-xl orven-btn-pearl flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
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
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate tabular-nums">
                    {history.length} {history.length === 1 ? "bill" : "bills"}{" "}
                    archived
                  </div>
                </div>
              </div>
              <ActionButton
                variant="pearl"
                size="sm"
                onClick={() => requestNavigation("new-bill")}
                className="w-full h-8"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Weekly Bill</span>
              </ActionButton>
            </div>
          )}
        </div>
      </aside>

      {/* Edge-to-Edge Main Content Canvas */}
      <div className="flex-1 h-full flex flex-col min-w-0 bg-[#f7f8fa] dark:bg-[#050608] overflow-hidden">
        {/* Decluttered Top Workspace Header */}
        <header
          className={`${
            isCompact ? "min-h-[3.1rem] px-4 py-1.5" : "min-h-[3.5rem] px-5 py-2"
          } shrink-0 border-b border-slate-200/80 dark:border-white/[0.055] flex flex-wrap items-center justify-between gap-x-3 gap-y-2 z-20 backdrop-blur-md bg-white/90 dark:bg-[#08090d]/90`}
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <button
              type="button"
              onClick={toggleSidebar}
              title={
                sidebarCollapsed
                  ? "Expand Sidebar (Ctrl+B)"
                  : "Collapse Sidebar (Ctrl+B)"
              }
              aria-label={
                sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"
              }
              className="w-8 h-8 -ml-1 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <span
              aria-hidden="true"
              className="h-4 w-px bg-slate-200 dark:bg-white/[0.08] shrink-0"
            />
            <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white truncate max-w-[300px] sm:max-w-md">
              {headerTitle}
            </h1>
            <span className="hidden lg:inline text-xs text-slate-400 dark:text-zinc-500 whitespace-nowrap">
              · {todayFormatted}
            </span>

            {activeView === "editor" && hasUnsavedChanges ? (
              <StatusPill tone="amber" dot>
                Unsaved changes
              </StatusPill>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await refreshHistory();
                  showToast("Reloaded bills from storage.");
                }}
                title="Click to reload bills from disk"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap tabular-nums bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] text-slate-600 dark:text-zinc-300 cursor-pointer transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {history.length} {history.length === 1 ? "bill" : "bills"}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {activeView === "dashboard" && (
              <SegmentedTabs
                size="xs"
                value={dashboardRange}
                onChange={setDashboardRange}
                options={TIME_RANGE_OPTIONS}
                ariaLabel="Select dashboard time period"
              />
            )}

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              title="Open Command Palette (Ctrl+K)"
              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 bg-[#eff2f6] hover:bg-[#e4e9f0] dark:bg-white/[0.055] dark:hover:bg-white/[0.095] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Command</span>
              <kbd className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                Ctrl+K
              </kbd>
            </button>

            <ActionButton
              variant="glass"
              size="sm"
              onClick={toggleTheme}
              title="Toggle Dark / Light Theme"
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
                onClick={() => requestNavigation("new-bill")}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Bill</span>
              </ActionButton>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main
          className={`flex-1 min-h-0 overflow-y-auto ${
            isCompact ? "p-4" : "p-5"
          } fl-stack`}
        >
          <div className="w-full max-w-[1440px] mx-auto fl-stack pb-8">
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
            {activeView === "settings" && <SettingsPanel />}
          </div>
        </main>
      </div>

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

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

      {/* Orven Floating Toast Notification with Undo Support */}
      {(deletedUndoBill || toastMessage) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 max-w-[min(32rem,calc(100vw-2.5rem))] pl-4 pr-2 py-2 rounded-2xl orven-card text-sm font-medium shadow-2xl border border-slate-200/80 dark:border-white/[0.08]"
        >
          <span className="min-w-0 break-words text-slate-800 dark:text-zinc-100">
            {deletedUndoBill
              ? `Deleted "${deletedUndoBill.title}"`
              : toastMessage}
          </span>
          {deletedUndoBill && (
            <ActionButton variant="pearl" size="sm" onClick={undoDeleteBill}>
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </ActionButton>
          )}
          <button
            type="button"
            onClick={dismissToast}
            title="Dismiss"
            aria-label="Dismiss notification"
            className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default App;

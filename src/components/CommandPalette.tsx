import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ORVEN_MEDIUM } from "../utils/motion";
import {
  Bookmark,
  Building2,
  CheckSquare,
  CornerDownLeft,
  Download,
  FileText,
  History,
  LayoutDashboard,
  Moon,
  PanelLeft,
  Plus,
  RefreshCw,
  RotateCcw,
  Rows3,
  Save,
  Search,
  Settings,
  Sun,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useAppContext } from "../store/AppContext";
import { computeBillTotal } from "../types";
import {
  formatDateRange,
  formatDateShort,
  getBillingCycleLabel,
} from "../utils/billingDates";
import {
  formatCurrencyAmount,
  getBillCurrencySymbol,
} from "../utils/invoiceMeta";

interface CommandItem {
  id: string;
  group: "Bills & Tasks" | "Navigate" | "Workspace";
  label: string;
  sublabel?: string;
  shortcut?: string;
  icon: React.ReactNode;
  keywords: string;
  onRun: () => void | Promise<void>;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onToggleSidebar?: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onToggleSidebar,
}) => {
  const {
    history,
    currentBill,
    activeView,
    settings,
    theme,
    density,
    uiScale,
    requestNavigation,
    setSettingsSection,
    saveCurrentBill,
    toggleSidebar,
    toggleDensity,
    toggleTheme,
    zoomIn,
    zoomOut,
    resetZoom,
    refreshHistory,
    showToast,
    appVersion,
    updateStatus,
    updateInfo,
    checkForUpdates,
  } = useAppContext();

  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIdx(0);
    const t = setTimeout(() => inputRef.current?.focus(), 15);
    return () => clearTimeout(t);
  }, [open]);

  const commands = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const items: CommandItem[] = [];

    // 1. Matching Bills & Tasks
    const billCandidates = q ? history : history.slice(0, 5);
    for (const bill of billCandidates) {
      const total = computeBillTotal(bill);
      const dateStr = formatDateShort(bill.date);
      const rangeStr =
        bill.periodStart && bill.periodEnd && bill.billingCycle !== "daily"
          ? formatDateRange(bill.periodStart, bill.periodEnd, "short")
          : "";
      const cycleStr = bill.billingCycle
        ? getBillingCycleLabel(bill.billingCycle)
        : "";

      const billMatches =
        !q ||
        bill.title.toLowerCase().includes(q) ||
        (bill.invoiceNumber || "").toLowerCase().includes(q) ||
        (bill.client?.name || "").toLowerCase().includes(q) ||
        (bill.poNumber || "").toLowerCase().includes(q) ||
        (bill.billingCycle || "").toLowerCase().includes(q);

      if (billMatches) {
        const billSym = getBillCurrencySymbol(bill, settings);
        items.push({
          id: `bill-${bill.id}`,
          group: "Bills & Tasks",
          label: bill.title,
          sublabel: [
            bill.client?.name,
            cycleStr,
            rangeStr || dateStr,
            formatCurrencyAmount(total, billSym),
          ]
            .filter(Boolean)
            .join(" | "),
          icon: <FileText className="w-4 h-4 text-emerald-500" />,
          keywords: `${bill.title} ${bill.invoiceNumber || ""} ${bill.client?.name || ""} ${bill.poNumber || ""} ${bill.billingCycle || ""} bill invoice`,
          onRun: () => requestNavigation({ type: "bill", bill }),
        });
      }

      if (q) {
        for (const task of bill.tasks) {
          const matchesTask =
            task.name.toLowerCase().includes(q) ||
            (task.description || "").toLowerCase().includes(q);
          if (matchesTask) {
            items.push({
              id: `task-${bill.id}-${task.id}`,
              group: "Bills & Tasks",
              label: task.name || "Untitled Task",
              sublabel: bill.title,
              icon: <CheckSquare className="w-4 h-4 text-sky-400" />,
              keywords: `${task.name} ${bill.title} task`,
              onRun: () => requestNavigation({ type: "bill", bill }),
            });
          }
        }
      }
    }

    // 2. Navigation
    const navItems: CommandItem[] = [
      {
        id: "nav-dashboard",
        group: "Navigate",
        label: "Go to Dashboard",
        icon: <LayoutDashboard className="w-4 h-4" />,
        keywords: "home overview revenue stats chart",
        onRun: () => requestNavigation("dashboard"),
      },
      {
        id: "nav-history",
        group: "Navigate",
        label: "Go to Billing History",
        sublabel: `${history.length} bills`,
        icon: <History className="w-4 h-4" />,
        keywords: "archive past bills list",
        onRun: () => requestNavigation("history"),
      },
      {
        id: "nav-clients",
        group: "Navigate",
        label: "Go to Clients",
        sublabel: `${(settings.clients || []).length} clients`,
        icon: <Building2 className="w-4 h-4" />,
        keywords: "clients directory customers contacts bill to",
        onRun: () => requestNavigation("clients"),
      },
      {
        id: "nav-templates",
        group: "Navigate",
        label: "Go to Task Templates",
        sublabel: `${(settings.taskTemplates || []).length} templates`,
        icon: <Bookmark className="w-4 h-4" />,
        keywords: "task templates deliverables presets rates reusable",
        onRun: () => requestNavigation("templates"),
      },
      {
        id: "nav-settings",
        group: "Navigate",
        label: "Go to Settings",
        icon: <Settings className="w-4 h-4" />,
        keywords: "preferences logo storage folder currency export schedule numbering",
        onRun: () => requestNavigation("settings"),
      },
    ];

    // 3. Workspace Actions
    const workspaceItems: CommandItem[] = [
      {
        id: "act-new-bill",
        group: "Workspace",
        label: "Create New Bill",
        icon: <Plus className="w-4 h-4 text-emerald-500" />,
        keywords: "new bill invoice create add weekly monthly daily custom",
        onRun: () => requestNavigation("new-bill"),
      },
      ...(activeView === "editor" && currentBill
        ? [
            {
              id: "act-save-bill",
              group: "Workspace" as const,
              label: `Save "${currentBill.title}"`,
              shortcut: "Ctrl+S",
              icon: <Save className="w-4 h-4 text-emerald-500" />,
              keywords: "save bill write disk",
              onRun: () => saveCurrentBill(),
            },
          ]
        : []),
      {
        id: "act-sidebar",
        group: "Workspace",
        label: "Toggle Sidebar",
        shortcut: "Ctrl+B",
        icon: <PanelLeft className="w-4 h-4" />,
        keywords: "collapse expand navigation sidebar",
        onRun: onToggleSidebar || toggleSidebar,
      },
      {
        id: "act-density",
        group: "Workspace",
        label:
          density === "compact"
            ? "Switch to Comfortable Density"
            : "Switch to Compact Density",
        shortcut: "Ctrl+Shift+D",
        icon: <Rows3 className="w-4 h-4" />,
        keywords: "density spacing compact comfortable",
        onRun: toggleDensity,
      },
      {
        id: "act-theme",
        group: "Workspace",
        label:
          theme === "dark"
            ? "Switch to Alabaster Light Theme"
            : "Switch to Orven Obsidian Dark Theme",
        icon:
          theme === "dark" ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          ),
        keywords: "dark light appearance mode theme",
        onRun: toggleTheme,
      },
      {
        id: "act-check-updates",
        group: "Workspace",
        label:
          updateStatus === "available" && updateInfo
            ? `Install Update v${updateInfo.latestVersion}`
            : "Check for Updates",
        sublabel:
          updateStatus === "available" && updateInfo
            ? `Current v${appVersion} to v${updateInfo.latestVersion}`
            : `Current v${appVersion}`,
        icon: <Download className="w-4 h-4 text-emerald-500" />,
        keywords: "update upgrade version release download check github",
        onRun: () => {
          setSettingsSection("storage");
          requestNavigation("settings");
          if (updateStatus !== "available" && updateStatus !== "downloaded") {
            checkForUpdates(true);
          }
        },
      },
      {
        id: "act-zoom-in",
        group: "Workspace",
        label: `Zoom In (Currently ${uiScale}%)`,
        shortcut: "Ctrl++",
        icon: <ZoomIn className="w-4 h-4" />,
        keywords: "zoom in scale larger bigger font size",
        onRun: zoomIn,
      },
      {
        id: "act-zoom-out",
        group: "Workspace",
        label: `Zoom Out (Currently ${uiScale}%)`,
        shortcut: "Ctrl+-",
        icon: <ZoomOut className="w-4 h-4" />,
        keywords: "zoom out scale smaller font size",
        onRun: zoomOut,
      },
      {
        id: "act-zoom-reset",
        group: "Workspace",
        label: "Reset UI Zoom to 100%",
        shortcut: "Ctrl+0",
        icon: <RotateCcw className="w-4 h-4" />,
        keywords: "zoom reset default 100 scale font size",
        onRun: resetZoom,
      },
      {
        id: "act-refresh",
        group: "Workspace",
        label: "Reload Bills from Storage Folder",
        icon: <RefreshCw className="w-4 h-4" />,
        keywords: "reload sync refresh disk",
        onRun: async () => {
          await refreshHistory();
          showToast("Reloaded bills from storage.");
        },
      },
    ];

    const filterList = (list: CommandItem[]) =>
      !q
        ? list
        : list.filter(
            (item) =>
              item.label.toLowerCase().includes(q) ||
              item.keywords.toLowerCase().includes(q) ||
              item.group.toLowerCase().includes(q)
          );

    return [
      ...items,
      ...filterList(navItems),
      ...filterList(workspaceItems),
    ];
  }, [
    query,
    history,
    currentBill,
    activeView,
    settings,
    density,
    theme,
    uiScale,
    requestNavigation,
    setSettingsSection,
    saveCurrentBill,
    toggleSidebar,
    onToggleSidebar,
    toggleDensity,
    toggleTheme,
    zoomIn,
    zoomOut,
    resetZoom,
    refreshHistory,
    showToast,
    appVersion,
    updateStatus,
    updateInfo,
    checkForUpdates,
  ]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector(
      `[data-cmd-idx="${activeIdx}"]`
    ) as HTMLElement | null;
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [open, activeIdx]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (commands.length ? (i + 1) % commands.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) =>
          commands.length ? (i - 1 + commands.length) % commands.length : 0
        );
      } else if (e.key === "Enter" && commands[activeIdx]) {
        e.preventDefault();
        const chosen = commands[activeIdx];
        onClose();
        chosen.onRun();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [open, commands, activeIdx, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14, ease: "easeOut" }}
          className="fixed inset-0 z-[9995] flex items-start justify-center pt-[13vh] px-4 bg-black/50 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command Palette"
            initial={{ opacity: 0, y: -10, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={ORVEN_MEDIUM}
            className="w-full max-w-xl rounded-2xl overflow-hidden bg-white/95 dark:bg-[#13161d]/95 backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.1] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200/80 dark:border-white/[0.07]">
              <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search bills, tasks, or run a command..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />
              <kbd className="px-1.5 py-0.5 rounded-md text-[0.6875rem] font-sans font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-zinc-400">
                Esc
              </kbd>
            </div>

            <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-1.5">
              {commands.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 dark:text-zinc-500">
                  No matching bills, tasks, or commands for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                commands.map((item, idx) => {
                  const showGroup =
                    idx === 0 || commands[idx - 1].group !== item.group;
                  const active = idx === activeIdx;
                  return (
                    <React.Fragment key={item.id}>
                      {showGroup && (
                        <div className="px-2.5 pt-2.5 pb-1 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                          {item.group}
                        </div>
                      )}
                      <button
                        type="button"
                        data-cmd-idx={idx}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => {
                          onClose();
                          item.onRun();
                        }}
                        className={`w-full px-2.5 py-2 rounded-xl text-xs text-left flex items-center justify-between gap-3 cursor-pointer transition-colors duration-100 ${
                          active
                            ? "bg-slate-100 dark:bg-white/[0.08] text-slate-900 dark:text-white"
                            : "text-slate-700 dark:text-zinc-300 hover:bg-slate-100/70 dark:hover:bg-white/[0.05]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0 truncate">
                          <span className="text-slate-400 dark:text-zinc-400 shrink-0">
                            {item.icon}
                          </span>
                          <span className="font-medium truncate">
                            {item.label}
                          </span>
                          {item.sublabel && (
                            <span className="text-xs tabular-nums text-slate-400 dark:text-zinc-500 shrink-0">
                              | {item.sublabel}
                            </span>
                          )}
                        </span>
                        {item.shortcut ? (
                          <kbd className="px-1.5 py-0.5 rounded-md text-[0.6875rem] font-sans font-medium bg-slate-200/70 dark:bg-white/[0.06] text-slate-500 dark:text-zinc-400 shrink-0">
                            {item.shortcut}
                          </kbd>
                        ) : active ? (
                          <CornerDownLeft className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />
                        ) : null}
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 border-t border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-400 dark:text-zinc-500">
              <span>Up/Down to navigate, Enter to run, Esc to close</span>
              <span className="font-medium">Ctrl+K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

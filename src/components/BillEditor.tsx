import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Edit2,
  Eye,
  FileCode2,
  FileDown,
  FileEdit,
  GripVertical,
  Inbox,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import { ORVEN_COLLAPSE, ORVEN_EASE } from "../utils/motion";
import {
  useAppContext,
  useSetCurrentBillDirty,
} from "../store/AppContext";
import {
  Bill,
  BillingCycle,
  Client,
  DiscountType,
  InvoiceStatus,
  Task,
  computeBillTotals,
  computeTaskTotal,
} from "../types";
import {
  BILLING_CYCLE_OPTIONS,
  computePeriodForBillingDate,
  diffDaysInclusive,
  extractYmd,
  normalizeBillingSchedule,
  ymdToNoonIso,
} from "../utils/billingDates";
import {
  INVOICE_STATUS_OPTIONS,
  formatCurrencyAmount,
  formatLinkedInvoiceTitle,
  getBillCurrencySymbol,
  getEffectiveInvoiceStatus,
  getInvoiceStatusMeta,
  isClientSnapshotOutdated,
  normalizeInvoiceNumbering,
  toClientSnapshot,
} from "../utils/invoiceMeta";
import { backendService } from "../services/backend";
import { renderRichDescriptionHtml } from "../utils/richMarkdown";
import { TaskForm } from "./TaskForm";
import { ClientModal } from "./ClientModal";
import { InvoicePreviewModal } from "./InvoicePreviewModal";
import { isModalDialogOpen, useHotkey } from "../hooks/useHotkey";
import {
  ActionButton,
  ConfirmModal,
  EmptyStateBox,
  FormulaBadge,
  IconActionButton,
  OrvenCollapse,
  OrvenDatePicker,
  OrvenDialog,
  OrvenInput,
  OrvenSelect,
  OrvenSubpanel,
  OrvenTooltip,
  SectionHeader,
  StatusPill,
  SurfaceCard,
} from "./ui/OrvenUI";

const isDescriptionEmpty = (html: string) => {
  const text = html.replace(/<[^>]*>/g, "").trim();
  return text.length === 0;
};

export const BillEditor: React.FC = () => {
  const {
    currentBill,
    history,
    settings,
    updateSettings,
    saveCurrentBill,
    deleteBill,
    saveClient,
    hasUnsavedChanges,
    showToast,
  } = useAppContext();
  const setCurrentBill = useSetCurrentBillDirty();

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [originalTaskData, setOriginalTaskData] = useState<Task | null>(null);
  const [pendingValidationError, setPendingValidationError] = useState<
    string | null
  >(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [collapsedTasks, setCollapsedTasks] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [exporting, setExporting] = useState<"html" | "pdf" | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [clientModalMode, setClientModalMode] = useState<"create" | "edit" | null>(
    null
  );
  const [taskLinkDialogOpen, setTaskLinkDialogOpen] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const taskSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "f" &&
        !editingTaskId &&
        !previewOpen &&
        !clientModalMode &&
        !confirmDeleteOpen &&
        !isModalDialogOpen()
      ) {
        e.preventDefault();
        taskSearchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingTaskId, previewOpen, clientModalMode, confirmDeleteOpen]);

  const toggleTaskCollapse = (taskId: string) => {
    setCollapsedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const allCollapsed =
    Boolean(currentBill?.tasks.length) &&
    currentBill!.tasks.every((t) => collapsedTasks.has(t.id));

  const toggleCollapseAll = () => {
    if (!currentBill) return;
    if (allCollapsed) {
      setCollapsedTasks(new Set());
    } else {
      setCollapsedTasks(new Set(currentBill.tasks.map((t) => t.id)));
    }
  };

  const addNewTask = () => {
    if (!currentBill) return;
    const newTask: Task = {
      id: crypto.randomUUID(),
      name: "",
      description: "",
      assets: [],
      costs: [],
    };
    setCurrentBill({ ...currentBill, tasks: [...currentBill.tasks, newTask] });
    setEditingTaskId(newTask.id);
    setOriginalTaskData(null);
  };

  useHotkey(
    "ctrl+s",
    () => {
      saveCurrentBill();
    },
    { ignoreWhenModalOpen: true }
  );
  useHotkey(
    "ctrl+n",
    () => {
      if (!editingTaskId) addNewTask();
    },
    { ignoreWhenModalOpen: true }
  );

  const clients = useMemo(() => settings.clients || [], [settings.clients]);
  const numCfg = useMemo(
    () => normalizeInvoiceNumbering(settings.invoiceNumbering),
    [settings.invoiceNumbering]
  );

  const duplicateInvoiceBill = useMemo(() => {
    if (!currentBill?.invoiceNumber?.trim()) return null;
    const normalized = currentBill.invoiceNumber.trim().toLowerCase();
    return (
      history.find(
        (b) =>
          b.id !== currentBill.id &&
          (b.invoiceNumber || "").trim().toLowerCase() === normalized
      ) || null
    );
  }, [currentBill?.id, currentBill?.invoiceNumber, history]);

  const clientOptions = useMemo(() => {
    const opts = [
      { value: "", label: "No Client" },
      ...clients.map((c) => ({
        value: c.id,
        label: c.id === settings.defaultClientId ? `${c.name} (Default)` : c.name,
        sublabel: c.code || c.email || undefined,
      })),
    ];
    if (
      currentBill?.client?.name &&
      (!currentBill.clientId ||
        !clients.some((c) => c.id === currentBill.clientId))
    ) {
      opts.splice(1, 0, {
        value: "__snapshot__",
        label: `${currentBill.client.name} (Snapshot)`,
        sublabel: currentBill.client.email || "Not in saved list",
      });
    }
    return opts;
  }, [clients, settings.defaultClientId, currentBill?.client, currentBill?.clientId]);

  if (!currentBill) return null;

  const sym = getBillCurrencySymbol(currentBill, settings);
  const schedule = normalizeBillingSchedule(settings.billingSchedule);
  const billingDateYmd = extractYmd(currentBill.date);
  const effectiveStatus = getEffectiveInvoiceStatus(currentBill);
  const statusMeta = getInvoiceStatusMeta(effectiveStatus);
  const totals = computeBillTotals(currentBill);

  const linkedClientFromSettings = currentBill.clientId
    ? clients.find((c) => c.id === currentBill.clientId) || null
    : null;

  const clientSnapshotOutdated = isClientSnapshotOutdated(
    linkedClientFromSettings,
    currentBill.client
  );

  const selectedClientDropdownValue = linkedClientFromSettings
    ? linkedClientFromSettings.id
    : currentBill.client?.name
    ? "__snapshot__"
    : "";

  const computeAutoTitle = (bill: Bill): string =>
    formatLinkedInvoiceTitle({
      titlePattern: numCfg.titlePattern,
      invoiceNumber: bill.invoiceNumber || "",
      billingDateYmd: extractYmd(bill.date),
      billingCycle: bill.billingCycle,
      periodStart: bill.periodStart,
      periodEnd: bill.periodEnd,
      clientName: bill.client?.name,
    });

  /**
   * Updates bill fields and automatically keeps the linked title synced unless
   * the user explicitly customized it (or it's a legacy bill with an existing custom title).
   */
  const updateBillWithAutoTitle = (patch: Partial<Bill>) => {
    const next: Bill = { ...currentBill, ...patch };
    const shouldAutoSync =
      next.titleCustomized === false ||
      (next.titleCustomized === undefined &&
        next.title === computeAutoTitle(currentBill));
    if (shouldAutoSync) {
      next.title = computeAutoTitle(next);
    }
    setCurrentBill(next);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCurrentBill({
      ...currentBill,
      title: val,
      titleCustomized: val.trim() !== computeAutoTitle(currentBill).trim(),
    });
  };

  const handleResetTitleToAuto = () => {
    setCurrentBill({
      ...currentBill,
      title: computeAutoTitle(currentBill),
      titleCustomized: false,
    });
  };

  const handleInvoiceNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateBillWithAutoTitle({ invoiceNumber: e.target.value });
  };

  const handleDateChange = (dateYmd: string) => {
    const cycle = currentBill.billingCycle;
    let shouldUpdatePeriod = false;
    if (cycle === "weekly" || cycle === "monthly" || cycle === "daily") {
      if (!currentBill.periodStart || !currentBill.periodEnd) {
        shouldUpdatePeriod = true;
      } else {
        const prevAuto = computePeriodForBillingDate(
          cycle,
          billingDateYmd,
          schedule
        );
        // Only overwrite the Service Period if the user hadn't manually customized it
        shouldUpdatePeriod =
          extractYmd(currentBill.periodStart) === prevAuto.periodStart &&
          extractYmd(currentBill.periodEnd) === prevAuto.periodEnd;
      }
    }
    const updatedPeriod =
      shouldUpdatePeriod &&
      (cycle === "weekly" || cycle === "monthly" || cycle === "daily")
        ? computePeriodForBillingDate(cycle, dateYmd, schedule)
        : null;

    updateBillWithAutoTitle({
      date: ymdToNoonIso(dateYmd),
      ...(updatedPeriod
        ? {
            periodStart: updatedPeriod.periodStart,
            periodEnd: updatedPeriod.periodEnd,
          }
        : {}),
    });
  };

  const handleCycleChange = (nextCycle: BillingCycle) => {
    if (nextCycle === "custom") {
      const existingRange =
        currentBill.periodStart && currentBill.periodEnd
          ? {
              periodStart: extractYmd(currentBill.periodStart),
              periodEnd: extractYmd(currentBill.periodEnd),
            }
          : computePeriodForBillingDate("custom", billingDateYmd, schedule);
      updateBillWithAutoTitle({
        billingCycle: "custom",
        periodStart: existingRange.periodStart,
        periodEnd: existingRange.periodEnd,
      });
      return;
    }

    const computed = computePeriodForBillingDate(
      nextCycle,
      billingDateYmd,
      schedule
    );
    updateBillWithAutoTitle({
      billingCycle: nextCycle,
      periodStart: computed.periodStart,
      periodEnd: computed.periodEnd,
    });
  };

  const handlePeriodStartChange = (nextStart: string) => {
    const prevEnd = currentBill.periodEnd
      ? extractYmd(currentBill.periodEnd)
      : nextStart;
    const nextEnd = nextStart > prevEnd ? nextStart : prevEnd;
    updateBillWithAutoTitle({
      billingCycle:
        currentBill.billingCycle === "daily"
          ? "custom"
          : currentBill.billingCycle || "custom",
      periodStart: nextStart,
      periodEnd: nextEnd,
    });
  };

  const handlePeriodEndChange = (nextEnd: string) => {
    const prevStart = currentBill.periodStart
      ? extractYmd(currentBill.periodStart)
      : nextEnd;
    const nextStart = nextEnd < prevStart ? nextEnd : prevStart;
    updateBillWithAutoTitle({
      billingCycle:
        currentBill.billingCycle === "daily"
          ? "custom"
          : currentBill.billingCycle || "custom",
      periodStart: nextStart,
      periodEnd: nextEnd,
    });
  };

  const handleStatusChange = (nextStatus: InvoiceStatus) => {
    setCurrentBill({
      ...currentBill,
      status: nextStatus,
      paidAt:
        nextStatus === "paid"
          ? currentBill.paidAt || new Date().toISOString()
          : undefined,
    });
  };

  const handleClientSelect = (val: string) => {
    if (!val) {
      updateBillWithAutoTitle({
        clientId: undefined,
        client: undefined,
        currencySymbol: undefined,
      });
      return;
    }
    if (val === "__snapshot__") return;
    const found = clients.find((c) => c.id === val);
    if (!found) return;
    updateBillWithAutoTitle({
      clientId: found.id,
      client: toClientSnapshot(found),
      ...(found.defaultCurrencySymbol
        ? { currencySymbol: found.defaultCurrencySymbol }
        : { currencySymbol: undefined }),
    });
  };

  const handleClientModalSubmit = async (
    clientData: Client,
    opts: { makeDefault: boolean; saveToSettings: boolean }
  ) => {
    if (clientModalMode === "create" || opts.saveToSettings) {
      const saved = await saveClient(clientData, opts.makeDefault);
      updateBillWithAutoTitle({
        clientId: saved.id,
        client: toClientSnapshot(saved),
        ...(saved.defaultCurrencySymbol
          ? { currencySymbol: saved.defaultCurrencySymbol }
          : {}),
      });
    } else {
      // Edit snapshot for this bill only
      updateBillWithAutoTitle({
        client: toClientSnapshot(clientData),
      });
      showToast("Updated client details for this invoice only.");
    }
  };

  /** Refreshes this invoice's frozen Bill To snapshot from the saved client in Settings. */
  const handleSyncClientFromSettings = () => {
    if (!linkedClientFromSettings) return;
    updateBillWithAutoTitle({
      client: toClientSnapshot(linkedClientFromSettings),
    });
    showToast("Bill To updated with the latest saved client details.");
  };

  const hasPeriod = Boolean(currentBill.periodStart && currentBill.periodEnd);
  const periodDays = hasPeriod
    ? diffDaysInclusive(currentBill.periodStart!, currentBill.periodEnd!)
    : null;

  const updateTask = (updated: Task) =>
    setCurrentBill({
      ...currentBill,
      tasks: currentBill.tasks.map((t) => (t.id === updated.id ? updated : t)),
    });

  const handleEditTask = (task: Task) => {
    setOriginalTaskData(JSON.parse(JSON.stringify(task)));
    setEditingTaskId(task.id);
  };

  const validateAndClose = (forceDiscard = false) => {
    const taskToEdit = currentBill.tasks.find((t) => t.id === editingTaskId);
    if (!taskToEdit) {
      setEditingTaskId(null);
      setOriginalTaskData(null);
      return;
    }

    if (forceDiscard) {
      if (!originalTaskData) {
        setCurrentBill({
          ...currentBill,
          tasks: currentBill.tasks.filter((t) => t.id !== editingTaskId),
        });
      } else {
        setCurrentBill({
          ...currentBill,
          tasks: currentBill.tasks.map((t) =>
            t.id === editingTaskId ? originalTaskData : t
          ),
        });
      }
      setEditingTaskId(null);
      setOriginalTaskData(null);
      setPendingValidationError(null);
      return;
    }

    if (!taskToEdit.name.trim()) {
      setPendingValidationError("Task name cannot be empty.");
      return;
    }
    const emptyCostItems = taskToEdit.costs.some(
      (c) => !c.label.trim() || c.unitCost === 0
    );
    if (emptyCostItems) {
      setPendingValidationError(
        "All cost items must have a label and a non-zero unit cost."
      );
      return;
    }

    setEditingTaskId(null);
    setOriginalTaskData(null);
    setPendingValidationError(null);
  };

  const deleteTask = (id: string) =>
    setCurrentBill({
      ...currentBill,
      tasks: currentBill.tasks.filter((t) => t.id !== id),
    });

  const duplicateTask = (task: Task) =>
    setCurrentBill({
      ...currentBill,
      tasks: [
        ...currentBill.tasks,
        {
          ...JSON.parse(JSON.stringify(task)),
          id: crypto.randomUUID(),
          name: `${task.name} (Copy)`,
        },
      ],
    });

  const handleExport = async (format: "html" | "pdf") => {
    setExporting(format);
    try {
      await saveCurrentBill();
      const result =
        format === "pdf"
          ? await backendService.exportPdf(currentBill, settings)
          : await backendService.exportHtml(currentBill, settings);
      if (!result.canceled) {
        showToast(
          format === "pdf"
            ? "Exported PDF successfully."
            : "Exported HTML successfully.",
          { filePath: result.path }
        );
      }
    } catch {
      showToast(`Failed to export ${format.toUpperCase()}.`);
    } finally {
      setExporting(null);
    }
  };

  const filteredTasks = currentBill.tasks.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description &&
        t.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const taskBeingEdited = editingTaskId
    ? currentBill.tasks.find((t) => t.id === editingTaskId) || null
    : null;

  const autoTitle = computeAutoTitle(currentBill);
  const showResetTitleBtn =
    currentBill.title.trim() !== autoTitle.trim() && Boolean(currentBill.invoiceNumber);

  const editClientSeed: Partial<Client> | null =
    clientModalMode === "edit"
      ? linkedClientFromSettings
        ? {
            ...linkedClientFromSettings,
            ...(currentBill.client || {}),
            id: linkedClientFromSettings.id,
          }
        : currentBill.client
        ? {
            id: currentBill.clientId || crypto.randomUUID(),
            ...currentBill.client,
          }
        : null
      : null;

  return (
    <div className="fl-stack">
      {/* Bill Metadata & Action Header Card */}
      <SurfaceCard className="space-y-4 overflow-hidden">
        {/* Title Row + Grand Total */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 min-w-0">
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <input
                value={currentBill.title}
                onChange={handleTitleChange}
                placeholder="Invoice Title"
                className="flex-1 min-w-0 w-full text-lg sm:text-xl md:text-2xl font-bold tracking-tight bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 border-b border-transparent hover:border-slate-300 dark:hover:border-white/[0.12] focus:border-emerald-500/60 focus:outline-none pb-1 transition-colors"
              />
              {showResetTitleBtn && (
                <OrvenTooltip content={`Reset title to "${autoTitle}"`}>
                  <button
                    type="button"
                    onClick={handleResetTitleToAuto}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[0.6875rem] font-medium text-slate-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Sync Title</span>
                  </button>
                </OrvenTooltip>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={statusMeta.tone} dot>
                {statusMeta.label}
              </StatusPill>
              {hasUnsavedChanges && (
                <StatusPill tone="amber" dot>
                  Unsaved
                </StatusPill>
              )}
              {duplicateInvoiceBill && (
                <StatusPill tone="rose" wrap>
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>
                    Duplicate Invoice # (also on &ldquo;{duplicateInvoiceBill.title}&rdquo;)
                  </span>
                </StatusPill>
              )}
            </div>
          </div>

          <div className="flex flex-row sm:flex-col items-baseline sm:items-end justify-between sm:justify-start gap-2 sm:gap-0.5 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-200/70 dark:border-white/[0.06]">
            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              {effectiveStatus === "paid" ? "Total Paid" : "Amount Due"}
            </span>
            <div className="flex flex-col items-end">
              <div className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white">
                {formatCurrencyAmount(totals.grandTotal, sym)}
              </div>
              {(totals.discountAmount > 0 || totals.taxAmount > 0) && (
                <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                  Subtotal {formatCurrencyAmount(totals.subtotal, sym)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Multi-Row Standard Invoice Metadata Grid */}
        <div className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
          {/* Metadata Row 1: Client (Bill To), Invoice #, Status, PO # */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-2 xl:col-span-5 space-y-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Client (Bill To)
              </label>
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="flex-1 min-w-0">
                  <OrvenSelect
                    size="sm"
                    value={selectedClientDropdownValue}
                    onChange={handleClientSelect}
                    options={clientOptions}
                    placeholder="Select client..."
                  />
                </div>
                {currentBill.client?.name && (
                  <IconActionButton
                    size="sm"
                    title="Edit client details"
                    onClick={() => setClientModalMode("edit")}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </IconActionButton>
                )}
                <IconActionButton
                  size="sm"
                  variant="emerald"
                  title="Add new client"
                  onClick={() => setClientModalMode("create")}
                >
                  <Plus className="w-3.5 h-3.5" />
                </IconActionButton>
              </div>
            </div>

            <div className="xl:col-span-3 space-y-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Invoice #
              </label>
              <OrvenInput
                size="sm"
                value={currentBill.invoiceNumber || ""}
                hasError={Boolean(duplicateInvoiceBill)}
                onChange={handleInvoiceNumberChange}
                placeholder="INV-2026-0001"
                className="tabular-nums"
              />
            </div>

            <div className="xl:col-span-2 space-y-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Status
              </label>
              <OrvenSelect
                size="sm"
                value={currentBill.status || "draft"}
                onChange={(val) => handleStatusChange(val as InvoiceStatus)}
                options={INVOICE_STATUS_OPTIONS}
              />
            </div>

            <div className="sm:col-span-2 xl:col-span-2 space-y-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                PO / Ref #
              </label>
              <OrvenInput
                size="sm"
                value={currentBill.poNumber || ""}
                onChange={(e) =>
                  setCurrentBill({ ...currentBill, poNumber: e.target.value })
                }
                onClear={() => setCurrentBill({ ...currentBill, poNumber: "" })}
                placeholder="Optional"
              />
            </div>
          </div>

          {/* Active Client Snapshot Preview Strip */}
          <OrvenCollapse open={Boolean(currentBill.client?.name)}>
            {currentBill.client?.name && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 rounded-xl bg-slate-100/75 dark:bg-white/[0.025] text-xs text-slate-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-zinc-200 min-w-0 truncate">
                  <Building2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate">{currentBill.client.name}</span>
                </span>
                {currentBill.client.contactName && (
                  <span>Attn: {currentBill.client.contactName}</span>
                )}
                {currentBill.client.email && (
                  <span className="truncate">{currentBill.client.email}</span>
                )}
                {currentBill.client.phone && (
                  <span className="tabular-nums">{currentBill.client.phone}</span>
                )}
                {currentBill.client.address && (
                  <span className="truncate max-w-[16.25rem]">
                    {currentBill.client.address.replace(/\s*\r?\n\s*/g, ", ")}
                  </span>
                )}
                {currentBill.client.taxId && (
                  <span className="tabular-nums">Tax ID: {currentBill.client.taxId}</span>
                )}
                {clientSnapshotOutdated && (
                  <OrvenTooltip content="The saved client in Clients Directory has newer details than this invoice">
                    <button
                      type="button"
                      onClick={handleSyncClientFromSettings}
                      className="ml-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg font-medium text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-400/10 hover:bg-amber-200/80 dark:hover:bg-amber-400/20 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Client details changed · Update</span>
                    </button>
                  </OrvenTooltip>
                )}
              </div>
            )}
          </OrvenCollapse>

          {/* Metadata Row 2: Billing Cycle, Invoice Date, Due Date, Service Period */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-12 gap-2.5 items-end">
            <div className="2xl:col-span-2 space-y-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Billing Cycle
              </label>
              <OrvenSelect
                size="sm"
                value={currentBill.billingCycle || ""}
                onChange={(val) => handleCycleChange(val as BillingCycle)}
                options={BILLING_CYCLE_OPTIONS}
                placeholder="Cycle..."
              />
            </div>

            <div className="2xl:col-span-3 space-y-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Invoice Date
              </label>
              <OrvenDatePicker
                size="sm"
                value={billingDateYmd}
                onChange={handleDateChange}
                ariaLabel="Invoice date"
              />
            </div>

            <div className="2xl:col-span-3 space-y-1 min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Due Date
              </label>
              <OrvenDatePicker
                size="sm"
                value={currentBill.dueDate ? extractYmd(currentBill.dueDate) : ""}
                onChange={(nextDue) =>
                  setCurrentBill({ ...currentBill, dueDate: nextDue })
                }
                placeholder="Optional due date"
                ariaLabel="Due date"
              />
            </div>

            {currentBill.billingCycle !== "daily" && (
              <div className="sm:col-span-2 lg:col-span-3 2xl:col-span-4 space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                    Service Period
                  </label>
                  {periodDays !== null && (
                    <span className="text-xs tabular-nums text-slate-400 dark:text-zinc-500">
                      {periodDays} {periodDays === 1 ? "day" : "days"}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5">
                  <div className="min-w-0">
                    <OrvenDatePicker
                      size="sm"
                      value={
                        currentBill.periodStart
                          ? extractYmd(currentBill.periodStart)
                          : ""
                      }
                      onChange={handlePeriodStartChange}
                      placeholder="Start"
                      ariaLabel="Service period start date"
                    />
                  </div>
                  <span className="hidden sm:inline text-xs text-slate-400 dark:text-zinc-500 text-center">
                    to
                  </span>
                  <div className="min-w-0">
                    <OrvenDatePicker
                      size="sm"
                      value={
                        currentBill.periodEnd
                          ? extractYmd(currentBill.periodEnd)
                          : ""
                      }
                      onChange={handlePeriodEndChange}
                      align="right"
                      placeholder="End"
                      ariaLabel="Service period end date"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
          <ActionButton
            variant="danger"
            size="sm"
            tooltip="Delete this bill from your database (undoable)"
            onClick={() => setConfirmDeleteOpen(true)}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Bill</span>
          </ActionButton>

          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              variant="glass"
              size="md"
              onClick={() => setPreviewOpen(true)}
              tooltip="Preview exact rendered HTML & PDF layout"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </ActionButton>
            <ActionButton
              variant={hasUnsavedChanges ? "emerald" : "glass"}
              size="md"
              onClick={() => saveCurrentBill()}
              tooltip="Save changes to workbills.db"
              shortcut="Ctrl+S"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </ActionButton>
            <ActionButton
              variant="glass"
              size="md"
              disabled={exporting !== null}
              tooltip="Export self-contained HTML invoice"
              onClick={() => handleExport("html")}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>{exporting === "html" ? "Exporting..." : "Export HTML"}</span>
            </ActionButton>
            <ActionButton
              variant="pearl"
              size="md"
              disabled={exporting !== null}
              tooltip="Export print-ready vector PDF invoice"
              onClick={() => handleExport("pdf")}
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{exporting === "pdf" ? "Generating..." : "Export PDF"}</span>
            </ActionButton>
          </div>
        </div>
      </SurfaceCard>

      {/* Tasks Section */}
      <div className="fl-stack">
        <SectionHeader
          title="Deliverables & Tasks"
          badge={
            <StatusPill tone="neutral">
              {currentBill.tasks.length}{" "}
              {currentBill.tasks.length === 1 ? "task" : "tasks"}
            </StatusPill>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {currentBill.tasks.length > 1 && (
                <ActionButton
                  variant="glass"
                  size="sm"
                  onClick={toggleCollapseAll}
                  title={allCollapsed ? "Expand all tasks" : "Collapse all tasks"}
                >
                  {allCollapsed ? (
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {allCollapsed ? "Expand All" : "Collapse All"}
                  </span>
                </ActionButton>
              )}
              <OrvenInput
                size="sm"
                inputRef={taskSearchRef}
                leftIcon={<Search className="w-3.5 h-3.5" />}
                placeholder="Filter tasks (Ctrl+F)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery("")}
                containerClassName="w-full sm:w-48 md:w-56"
              />
              <ActionButton
                variant="pearl"
                size="md"
                onClick={addNewTask}
                tooltip="Add a new deliverable task"
                shortcut="Ctrl+N"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </ActionButton>
            </div>
          }
        />

        {currentBill.tasks.length === 0 ? (
          <SurfaceCard>
            <EmptyStateBox
              icon={<Inbox className="w-5 h-5" />}
              title="No tasks added yet"
              subtitle="Add tasks with rich notes, cost line items, and deliverable assets."
              action={
                <ActionButton
                  variant="pearl"
                  size="md"
                  onClick={addNewTask}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Task
                </ActionButton>
              }
            />
          </SurfaceCard>
        ) : filteredTasks.length === 0 ? (
          <SurfaceCard>
            <EmptyStateBox
              icon={<Search className="w-5 h-5" />}
              title={`No tasks matching "${searchQuery}"`}
              subtitle="Try a different keyword or clear the filter to see all deliverables."
              action={
                <ActionButton
                  variant="glass"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                >
                  Clear Filter
                </ActionButton>
              }
            />
          </SurfaceCard>
        ) : (
          <Reorder.Group
            axis="y"
            values={filteredTasks}
            onReorder={(newOrder) => {
              const reorderedIds = newOrder.map((t) => t.id);
              const nonFiltered = currentBill.tasks.filter(
                (t) => !reorderedIds.includes(t.id)
              );
              setCurrentBill({
                ...currentBill,
                tasks: [...newOrder, ...nonFiltered],
              });
            }}
            className="fl-stack"
          >
            {filteredTasks.map((task) => {
              const taskTotal = computeTaskTotal(task);
              const isCollapsed = collapsedTasks.has(task.id);

              return (
                <Reorder.Item
                  key={task.id}
                  value={task}
                  as="div"
                  whileDrag={{
                    scale: 1.01,
                    boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
                  }}
                  className="orven-card rounded-2xl overflow-hidden group"
                >
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-4 py-3 cursor-pointer hover:bg-slate-100/70 dark:hover:bg-white/[0.03] transition-colors select-none"
                    onClick={() => toggleTaskCollapse(task.id)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      handleEditTask(task);
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <OrvenTooltip content="Drag to reorder task">
                        <span
                          className="text-slate-400 dark:text-zinc-600 shrink-0 cursor-grab active:cursor-grabbing hover:text-slate-700 dark:hover:text-zinc-300"
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                      </OrvenTooltip>
                      <span className="text-slate-400 dark:text-zinc-500 shrink-0">
                        <ChevronRight
                          className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isCollapsed ? "rotate-0" : "rotate-90"
                          }`}
                        />
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white break-words min-w-0">
                        {task.name || "Untitled Task"}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-auto">
                      <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <IconActionButton
                          size="sm"
                          tooltip="Duplicate task"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateTask(task);
                          }}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          tooltip="Edit task (or double-click card)"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditTask(task);
                          }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          variant="danger"
                          tooltip="Delete task"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteTask(task.id);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold tabular-nums min-w-[4.5rem] text-right">
                        {formatCurrencyAmount(taskTotal, sym)}
                      </span>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={ORVEN_COLLAPSE}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-3 space-y-3 border-t border-slate-200/70 dark:border-white/[0.06]">
                          {task.description &&
                            !isDescriptionEmpty(task.description) && (
                              <div
                                onClick={(e) => {
                                  const anchor = (
                                    e.target as HTMLElement | null
                                  )?.closest("a");
                                  if (anchor?.getAttribute("href")) {
                                    e.preventDefault();
                                    backendService.openExternalUrl(
                                      anchor.getAttribute("href")!
                                    );
                                  }
                                }}
                                className="orven-rich-content text-xs sm:text-[0.8125rem] text-slate-600 dark:text-zinc-300 leading-relaxed"
                                dangerouslySetInnerHTML={{
                                  __html: renderRichDescriptionHtml(
                                    task.description
                                  ),
                                }}
                              />
                            )}

                          {task.costs.length > 0 && (
                            <div className="orven-subpanel rounded-xl p-3 space-y-1.5">
                              {task.costs.map((cost) => (
                                <div
                                  key={cost.id}
                                  className="flex items-start justify-between gap-3 text-xs tabular-nums"
                                >
                                  <span className="text-slate-800 dark:text-zinc-200 font-medium min-w-0 flex-1 break-words">
                                    {cost.label || "Item"}{" "}
                                    <span className="text-slate-500 dark:text-zinc-400 font-normal">
                                      ({cost.quantity}
                                      {cost.unit ? ` ${cost.unit}` : ""} x{" "}
                                      {formatCurrencyAmount(cost.unitCost, sym)})
                                    </span>
                                  </span>
                                  <span className="font-semibold text-slate-900 dark:text-white shrink-0">
                                    {formatCurrencyAmount(
                                      cost.quantity * cost.unitCost,
                                      sym
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {task.assets.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
                                Assets
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {task.assets.map((asset) =>
                                  asset.url ? (
                                    <button
                                      key={asset.id}
                                      type="button"
                                      onClick={() =>
                                        backendService.openExternalUrl(asset.url)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-xs text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                                    >
                                      <span>{asset.name || asset.url}</span>
                                      <ArrowUpRight className="w-3 h-3" />
                                    </button>
                                  ) : (
                                    <StatusPill key={asset.id} tone="neutral">
                                      {asset.name || "Unnamed"}
                                    </StatusPill>
                                  )
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
        )}

        {/* Summary, Tax, Discount, Payment Instructions & Notes */}
        <SurfaceCard className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Payment Instructions & Notes */}
          <div className="xl:col-span-7 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                Payment Instructions &amp; Invoice Notes
              </span>
              <button
                type="button"
                onClick={() => setNotesExpanded((v) => !v)}
                className="text-[0.6875rem] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {notesExpanded ? "Collapse" : "Edit Payment & Notes"}
              </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {notesExpanded ? (
                <motion.div
                  key="notes-expanded"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: ORVEN_EASE }}
                  className="space-y-3"
                >
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                      Payment Instructions (Bank / IBAN / ACH / UPI / PayPal / Wise)
                    </label>
                    <textarea
                      rows={3}
                      value={currentBill.paymentInstructions || ""}
                      onChange={(e) =>
                        setCurrentBill({
                          ...currentBill,
                          paymentInstructions: e.target.value,
                        })
                      }
                      placeholder="Bank name, account number, routing/IBAN, or payment link..."
                      className="w-full rounded-xl px-3 py-2 text-xs bg-slate-100/90 dark:bg-[#090b10]/90 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 border border-slate-200/80 dark:border-white/[0.08] focus:outline-none focus:border-emerald-500/60 transition-colors resize-y"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                      Footer Notes / Terms
                    </label>
                    <textarea
                      rows={2}
                      value={currentBill.notes || ""}
                      onChange={(e) =>
                        setCurrentBill({ ...currentBill, notes: e.target.value })
                      }
                      placeholder="Thank you for your business! Payment due within 14 days."
                      className="w-full rounded-xl px-3 py-2 text-xs bg-slate-100/90 dark:bg-[#090b10]/90 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 border border-slate-200/80 dark:border-white/[0.08] focus:outline-none focus:border-emerald-500/60 transition-colors resize-y"
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="notes-collapsed"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: ORVEN_EASE }}
                  role="button"
                  tabIndex={0}
                  onClick={() => setNotesExpanded(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setNotesExpanded(true);
                    }
                  }}
                  className="orven-subpanel rounded-xl p-3 space-y-1.5 text-xs text-slate-500 dark:text-zinc-400 cursor-pointer hover:brightness-[0.98] dark:hover:brightness-110 transition-all"
                >
                  {currentBill.paymentInstructions?.trim() ? (
                    <p className="line-clamp-2 whitespace-pre-line text-slate-700 dark:text-zinc-300">
                      <strong className="text-slate-500 dark:text-zinc-400 font-medium">
                        Payment:{" "}
                      </strong>
                      {currentBill.paymentInstructions}
                    </p>
                  ) : (
                    <p>No payment instructions added yet. Click to add.</p>
                  )}
                  {currentBill.notes?.trim() && (
                    <p className="line-clamp-2 whitespace-pre-line text-slate-600 dark:text-zinc-400">
                      <strong className="font-medium">Notes: </strong>
                      {currentBill.notes}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Subtotal, Discount, Tax & Grand Total */}
          <div className="xl:col-span-5 min-w-0">
            <OrvenSubpanel className="space-y-3">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-slate-500 dark:text-zinc-400">
                  Subtotal ({currentBill.tasks.length}{" "}
                  {currentBill.tasks.length === 1 ? "task" : "tasks"})
                </span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatCurrencyAmount(totals.subtotal, sym)}
                </span>
              </div>

              {/* Discount Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 dark:text-zinc-400 shrink-0">
                  Discount
                </span>
                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                  <div className="w-16">
                    <OrvenSelect
                      size="sm"
                      value={currentBill.discountType || "percent"}
                      onChange={(val) =>
                        setCurrentBill({
                          ...currentBill,
                          discountType: val as DiscountType,
                        })
                      }
                      options={[
                        { value: "percent", label: "%" },
                        { value: "fixed", label: sym },
                      ]}
                    />
                  </div>
                  <OrvenInput
                    size="sm"
                    type="number"
                    min="0"
                    step="any"
                    value={
                      currentBill.discountValue !== undefined &&
                      currentBill.discountValue !== 0
                        ? String(currentBill.discountValue)
                        : ""
                    }
                    onChange={(e) =>
                      setCurrentBill({
                        ...currentBill,
                        discountValue: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="0"
                    containerClassName="w-20"
                    className="tabular-nums text-right"
                  />
                  <span className="w-16 sm:w-20 text-right tabular-nums text-slate-600 dark:text-zinc-300">
                    {totals.discountAmount > 0
                      ? `-${formatCurrencyAmount(totals.discountAmount, sym)}`
                      : "-"}
                  </span>
                </div>
              </div>

              {/* Tax Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <OrvenInput
                  size="sm"
                  value={currentBill.taxLabel ?? "Tax"}
                  onChange={(e) =>
                    setCurrentBill({ ...currentBill, taxLabel: e.target.value })
                  }
                  placeholder="Tax"
                  containerClassName="w-24"
                />
                <div className="flex items-center gap-1.5">
                  <OrvenInput
                    size="sm"
                    type="number"
                    min="0"
                    step="any"
                    value={
                      currentBill.taxRate !== undefined &&
                      currentBill.taxRate !== 0
                        ? String(currentBill.taxRate)
                        : ""
                    }
                    onChange={(e) =>
                      setCurrentBill({
                        ...currentBill,
                        taxRate: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="0%"
                    containerClassName="w-20"
                    className="tabular-nums text-right"
                  />
                  <span className="w-16 sm:w-20 text-right tabular-nums text-slate-600 dark:text-zinc-300">
                    {totals.taxAmount > 0
                      ? `+${formatCurrencyAmount(totals.taxAmount, sym)}`
                      : "-"}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-200/70 dark:border-white/[0.08] flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
                  {effectiveStatus === "paid" ? "Total Paid" : "Grand Total"}
                </span>
                <span className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrencyAmount(totals.grandTotal, sym)}
                </span>
              </div>
            </OrvenSubpanel>
          </div>
        </SurfaceCard>
      </div>

      {/* Edit / New Task Orven Dialog */}
      <OrvenDialog
        open={Boolean(taskBeingEdited)}
        closeOnEscape={!pendingValidationError && !taskLinkDialogOpen}
        onClose={() => validateAndClose(false)}
        title={originalTaskData ? "Edit Task" : "New Task"}
        subtitle="Configure deliverables, Markdown/rich notes, asset links, and itemized rates (inline math supported)."
        icon={<FileEdit className="w-4 h-4" />}
        maxWidthClass="max-w-4xl"
        headerBadge={
          taskBeingEdited ? (
            <StatusPill tone="emerald">
              <span className="tabular-nums font-semibold">
                {formatCurrencyAmount(computeTaskTotal(taskBeingEdited), sym)}
              </span>
            </StatusPill>
          ) : undefined
        }
        footerLeft={
          taskBeingEdited ? (
            <FormulaBadge
              expression={`${taskBeingEdited.costs.length} cost ${
                taskBeingEdited.costs.length === 1 ? "item" : "items"
              }, ${taskBeingEdited.assets.length} ${
                taskBeingEdited.assets.length === 1 ? "asset" : "assets"
              }`}
              result={formatCurrencyAmount(computeTaskTotal(taskBeingEdited), sym)}
            />
          ) : undefined
        }
        footerRight={
          <>
            <ActionButton
              variant="glass"
              size="md"
              onClick={() => validateAndClose(true)}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="pearl"
              size="md"
              onClick={() => validateAndClose(false)}
            >
              {originalTaskData ? "Save Task" : "Add Task"}
            </ActionButton>
          </>
        }
      >
        {taskBeingEdited && (
          <TaskForm
            task={taskBeingEdited}
            onUpdate={updateTask}
            currencySymbol={sym}
            showErrors={Boolean(pendingValidationError)}
            onNestedDialogChange={setTaskLinkDialogOpen}
          />
        )}
      </OrvenDialog>

      {/* Client Create / Edit Modal */}
      <ClientModal
        open={clientModalMode !== null}
        onClose={() => setClientModalMode(null)}
        mode={clientModalMode || "create"}
        initialClient={editClientSeed}
        showSyncOption={clientModalMode === "edit"}
        isCurrentlyDefault={
          clientModalMode === "edit" &&
          Boolean(
            linkedClientFromSettings &&
              linkedClientFromSettings.id === settings.defaultClientId
          )
        }
        onSubmit={handleClientModalSubmit}
      />

      {/* Live Invoice Preview Modal */}
      <InvoicePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        bill={currentBill}
        settings={settings}
        clientSnapshotOutdated={clientSnapshotOutdated}
        onSyncClient={handleSyncClientFromSettings}
        onUpdateExportOptions={(partial) =>
          updateSettings(
            {
              exportOptions: {
                ...settings.exportOptions,
                ...partial,
              },
            },
            true
          )
        }
        onExport={handleExport}
        exporting={exporting}
      />

      {/* Validation Error Modal */}
      <ConfirmModal
        open={Boolean(pendingValidationError)}
        title="Incomplete Task Details"
        description={pendingValidationError || ""}
        confirmLabel="Fix It"
        cancelLabel="Discard Changes"
        tone="pearl"
        onConfirm={() => setPendingValidationError(null)}
        onCancel={() => validateAndClose(true)}
      />

      {/* Delete Bill Confirmation Modal */}
      <ConfirmModal
        open={confirmDeleteOpen}
        title={`Delete "${currentBill.title}"?`}
        description="This bill will be removed from your storage folder. You can immediately Undo from the notification banner if needed."
        confirmLabel="Delete Bill"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          deleteBill(currentBill.id);
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};

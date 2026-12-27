import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Copy,
  FileCode2,
  FileDown,
  FileText,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { ORVEN_EASE } from "../utils/motion";
import { useAppContext } from "../store/AppContext";
import { Bill, EffectiveInvoiceStatus, computeBillTotal } from "../types";
import {
  formatDateRange,
  formatDateShort,
  getBillingCycleLabel,
} from "../utils/billingDates";
import {
  formatCurrencyAmount,
  getBillCurrencySymbol,
  getEffectiveInvoiceStatus,
  getInvoiceStatusMeta,
} from "../utils/invoiceMeta";
import { backendService } from "../services/backend";
import { isModalDialogOpen } from "../hooks/useHotkey";
import {
  ActionButton,
  ConfirmModal,
  EmptyStateBox,
  IconActionButton,
  OrvenInput,
  SectionHeader,
  SegmentedTabs,
  StatusPill,
  SurfaceCard,
} from "./ui/OrvenUI";

interface HistoryViewProps {
  onOpenBillContextMenu?: (e: React.MouseEvent, bill: Bill) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  onOpenBillContextMenu,
}) => {
  const {
    history,
    settings,
    requestNavigation,
    duplicateBill,
    deleteBill,
    showToast,
  } = useAppContext();

  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [statusFilter, setStatusFilter] = useState<"all" | EffectiveInvoiceStatus>(
    "all"
  );
  const [pendingDelete, setPendingDelete] = useState<Bill | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "f" &&
        !pendingDelete &&
        !isModalDialogOpen()
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDelete]);

  const sym = settings.currencySymbol || "$";

  const sorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = history.filter((b) => {
      if (statusFilter !== "all" && getEffectiveInvoiceStatus(b) !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const titleMatch = b.title.toLowerCase().includes(q);
      const invMatch = (b.invoiceNumber || "").toLowerCase().includes(q);
      const cycleMatch = (b.billingCycle || "").toLowerCase().includes(q);
      const clientMatch = (b.client?.name || "").toLowerCase().includes(q);
      const poMatch = (b.poNumber || "").toLowerCase().includes(q);
      const tasksMatch = b.tasks.some(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          (t.description || "").toLowerCase().includes(q)
      );
      return (
        titleMatch ||
        invMatch ||
        cycleMatch ||
        clientMatch ||
        poMatch ||
        tasksMatch
      );
    });
    return [...filtered].sort((a, b) => {
      const dA = new Date(a.date).getTime();
      const dB = new Date(b.date).getTime();
      return sortOrder === "desc" ? dB - dA : dA - dB;
    });
  }, [history, searchQuery, sortOrder, statusFilter]);

  const currencyTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const bill of sorted) {
      const bSym = getBillCurrencySymbol(bill, settings);
      map.set(bSym, (map.get(bSym) || 0) + computeBillTotal(bill));
    }
    return Array.from(map.entries()).map(([c, amt]) =>
      formatCurrencyAmount(amt, c)
    );
  }, [sorted, settings]);

  const handleQuickExport = async (bill: Bill, format: "html" | "pdf") => {
    try {
      showToast(
        format === "pdf" ? "Generating PDF..." : "Exporting HTML..."
      );
      const res =
        format === "pdf"
          ? await backendService.exportPdf(bill, settings)
          : await backendService.exportHtml(bill, settings);
      if (!res.canceled) {
        showToast(
          `Exported ${format.toUpperCase()} for "${bill.title}"`,
          { filePath: res.path }
        );
      }
    } catch {
      showToast(`Failed to export ${format.toUpperCase()}.`);
    }
  };

  return (
    <div className="fl-stack">
      {/* Search & Sort Toolbar */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<FileText className="w-4 h-4" />}
          title="All Archived Bills"
          description="Search by title, client, invoice #, PO #, or task description. Right-click any row for quick actions."
          badge={
            <StatusPill tone="emerald" wrap>
              <span className="tabular-nums">
                {sorted.length} {sorted.length === 1 ? "bill" : "bills"} |{" "}
                {currencyTotals.length > 0
                  ? currencyTotals.join(" + ")
                  : formatCurrencyAmount(0, sym)}
              </span>
            </StatusPill>
          }
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <OrvenInput
            size="md"
            inputRef={searchRef}
            leftIcon={<Search className="w-3.5 h-3.5" />}
            placeholder="Search bills, clients, invoice #, PO #, or task notes (Ctrl+F)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery("")}
            containerClassName="flex-1"
          />
          <SegmentedTabs
            size="sm"
            value={sortOrder}
            onChange={setSortOrder}
            options={[
              { value: "desc", label: "Newest First" },
              { value: "asc", label: "Oldest First" },
            ]}
            ariaLabel="Sort billing history"
          />
        </div>

        <div className="overflow-x-auto max-w-full pb-0.5">
          <SegmentedTabs<"all" | EffectiveInvoiceStatus>
            size="sm"
            value={statusFilter}
            onChange={setStatusFilter}
            className="!flex-nowrap w-max min-w-full sm:min-w-0"
            options={[
              { value: "all", label: "All" },
              { value: "draft", label: "Draft" },
              { value: "sent", label: "Sent" },
              { value: "paid", label: "Paid" },
              { value: "overdue", label: "Overdue" },
              { value: "void", label: "Void" },
            ]}
            ariaLabel="Filter by invoice status"
          />
        </div>
      </SurfaceCard>

      {/* Bill List */}
      <SurfaceCard noPadding className="overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          {sorted.length === 0 ? (
            <motion.div
              key="history-empty"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: ORVEN_EASE }}
            >
              <EmptyStateBox
                icon={<FileText className="w-5 h-5" />}
                title={
                  history.length === 0
                    ? "No billing history yet"
                    : `No bills matching "${searchQuery}"`
                }
                subtitle={
                  history.length === 0
                    ? "Create your first work bill to see it archived here."
                    : "Try another search term or clear the filter."
                }
                action={
                  history.length === 0 ? (
                    <ActionButton
                      variant="pearl"
                      size="md"
                      onClick={() => requestNavigation("new-bill")}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create First Bill
                    </ActionButton>
                  ) : (
                    <ActionButton
                      variant="glass"
                      size="sm"
                      onClick={() => {
                        setSearchQuery("");
                        setStatusFilter("all");
                      }}
                    >
                      Clear Filters
                    </ActionButton>
                  )
                }
              />
            </motion.div>
          ) : (
            <motion.div
              key={`history-list-${statusFilter}-${sortOrder}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14, ease: ORVEN_EASE }}
              className="divide-y divide-slate-200/70 dark:divide-white/[0.05]"
            >
              {sorted.map((bill) => {
                const total = computeBillTotal(bill);
                const billSym = getBillCurrencySymbol(bill, settings);
                const effStatus = getEffectiveInvoiceStatus(bill);
                const statusMeta = getInvoiceStatusMeta(effStatus);
                const dateStr = formatDateShort(bill.date);
                const dueStr = bill.dueDate ? formatDateShort(bill.dueDate) : "";
                const rangeStr =
                  bill.periodStart && bill.periodEnd
                    ? formatDateRange(bill.periodStart, bill.periodEnd, "short")
                    : "";

                return (
                  <div
                    key={bill.id}
                    onContextMenu={(e) => onOpenBillContextMenu?.(e, bill)}
                    className="fl-cell flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-100/75 dark:hover:bg-white/[0.03] transition-colors group"
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => requestNavigation({ type: "bill", bill })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          requestNavigation({ type: "bill", bill });
                        }
                      }}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white truncate">
                          {bill.title}
                        </span>
                        {bill.status && (
                          <StatusPill tone={statusMeta.tone} dot>
                            {statusMeta.label}
                          </StatusPill>
                        )}
                        {bill.client?.name && (
                          <StatusPill tone="neutral">{bill.client.name}</StatusPill>
                        )}
                        {bill.billingCycle && (
                          <StatusPill tone="sky">
                            {getBillingCycleLabel(bill.billingCycle)}
                          </StatusPill>
                        )}
                        {bill.invoiceNumber && (
                          <StatusPill tone="neutral">
                            <span className="tabular-nums text-[0.6875rem]">
                              {bill.invoiceNumber}
                            </span>
                          </StatusPill>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                        Invoice Date {dateStr}
                        {dueStr ? ` | Due ${dueStr}` : ""}
                        {rangeStr && bill.billingCycle !== "daily"
                          ? ` | Service Period: ${rangeStr}`
                          : ""}{" "}
                        | {bill.tasks.length}{" "}
                        {bill.tasks.length === 1 ? "task" : "tasks"}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                          Total
                        </div>
                        <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrencyAmount(total, billSym)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <IconActionButton
                          size="sm"
                          tooltip="Duplicate bill with next invoice #"
                          onClick={() => duplicateBill(bill)}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          tooltip="Export self-contained HTML invoice"
                          onClick={() => handleQuickExport(bill, "html")}
                        >
                          <FileCode2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          tooltip="Export vector PDF invoice"
                          onClick={() => handleQuickExport(bill, "pdf")}
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <ActionButton
                          variant="glass"
                          size="sm"
                          tooltip="Open bill in editor"
                          onClick={() =>
                            requestNavigation({ type: "bill", bill })
                          }
                        >
                          Open
                        </ActionButton>
                        <IconActionButton
                          size="sm"
                          variant="danger"
                          tooltip="Delete bill (undoable)"
                          onClick={() => setPendingDelete(bill)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </SurfaceCard>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={pendingDelete ? `Delete "${pendingDelete.title}"?` : ""}
        description="This bill will be removed from your WorkBills database. You can Undo immediately from the bottom notification."
        confirmLabel="Delete Bill"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={() => {
          if (pendingDelete) {
            deleteBill(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Copy,
  FileCode2,
  FileDown,
  FileText,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useAppContext } from "../store/AppContext";
import { Bill, computeBillTotal } from "../types";
import { backendService } from "../services/backend";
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
  const [pendingDelete, setPendingDelete] = useState<Bill | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sym = settings.currencySymbol || "$";

  const sorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = history.filter((b) => {
      if (!q) return true;
      const titleMatch = b.title.toLowerCase().includes(q);
      const invMatch = (b.invoiceNumber || "").toLowerCase().includes(q);
      const tasksMatch = b.tasks.some(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          (t.description || "").toLowerCase().includes(q)
      );
      return titleMatch || invMatch || tasksMatch;
    });
    return [...filtered].sort((a, b) => {
      const dA = new Date(a.date).getTime();
      const dB = new Date(b.date).getTime();
      return sortOrder === "desc" ? dB - dA : dA - dB;
    });
  }, [history, searchQuery, sortOrder]);

  const filteredTotal = useMemo(
    () => sorted.reduce((acc, b) => acc + computeBillTotal(b), 0),
    [sorted]
  );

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
          `Exported ${format.toUpperCase()} for "${bill.title}"`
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
          description="Search by bill title, invoice number, or task description · right-click any row for quick actions"
          badge={
            <StatusPill tone="emerald">
              <span className="tabular-nums">
                {sorted.length} {sorted.length === 1 ? "bill" : "bills"} · {sym}
                {filteredTotal.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </StatusPill>
          }
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <OrvenInput
            size="md"
            inputRef={searchRef}
            leftIcon={<Search className="w-3.5 h-3.5" />}
            placeholder="Search bills, invoice numbers, or task notes (Ctrl+F)..."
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
      </SurfaceCard>

      {/* Bill List */}
      <SurfaceCard noPadding className="overflow-hidden">
        {sorted.length === 0 ? (
          <EmptyStateBox
            icon={<FileText className="w-5 h-5" />}
            title={
              history.length === 0
                ? "No billing history yet"
                : `No bills matching "${searchQuery}"`
            }
            subtitle={
              history.length === 0
                ? "Create your first weekly work bill to see it archived here."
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
                  onClick={() => setSearchQuery("")}
                >
                  Clear Search
                </ActionButton>
              )
            }
          />
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
            {sorted.map((bill) => {
              const total = computeBillTotal(bill);
              const dateStr = new Date(bill.date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              });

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
                      {bill.invoiceNumber && (
                        <StatusPill tone="neutral">
                          <span className="font-mono text-[10px]">
                            {bill.invoiceNumber}
                          </span>
                        </StatusPill>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                      {dateStr} · {bill.tasks.length}{" "}
                      {bill.tasks.length === 1 ? "task" : "tasks"}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        Total
                      </div>
                      <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {sym}
                        {total.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <IconActionButton
                        size="sm"
                        title="Duplicate bill"
                        onClick={() => duplicateBill(bill)}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </IconActionButton>
                      <IconActionButton
                        size="sm"
                        title="Export HTML"
                        onClick={() => handleQuickExport(bill, "html")}
                      >
                        <FileCode2 className="w-3.5 h-3.5" />
                      </IconActionButton>
                      <IconActionButton
                        size="sm"
                        title="Export PDF"
                        onClick={() => handleQuickExport(bill, "pdf")}
                      >
                        <FileDown className="w-3.5 h-3.5" />
                      </IconActionButton>
                      <ActionButton
                        variant="glass"
                        size="sm"
                        onClick={() =>
                          requestNavigation({ type: "bill", bill })
                        }
                      >
                        Open
                      </ActionButton>
                      <IconActionButton
                        size="sm"
                        variant="danger"
                        title="Delete bill"
                        onClick={() => setPendingDelete(bill)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconActionButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={pendingDelete ? `Delete "${pendingDelete.title}"?` : ""}
        description="This bill JSON file will be removed from your storage folder. You can Undo immediately from the bottom notification."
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

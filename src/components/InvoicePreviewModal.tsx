import React, { useEffect, useMemo, useState } from "react";
import { Eye, FileCode2, FileDown, RefreshCw, SlidersHorizontal } from "lucide-react";
import { Bill, ExportOptions, ExportThemeStyle, Settings } from "../types";
import { generateBillHtml } from "../utils/exportHtml";
import {
  NormalizedExportOptions,
  buildSmartExportFilename,
  normalizeExportOptions,
} from "../utils/invoiceMeta";
import { backendService } from "../services/backend";
import {
  ActionButton,
  OrvenCollapse,
  OrvenDialog,
  OrvenSwitch,
  SegmentedTabs,
  StatusPill,
} from "./ui/OrvenUI";

interface InvoicePreviewModalProps {
  open: boolean;
  onClose: () => void;
  bill: Bill;
  settings: Settings;
  /** True when the linked saved client has newer details than this bill's Bill To snapshot. */
  clientSnapshotOutdated?: boolean;
  onSyncClient?: () => void;
  onUpdateExportOptions: (partial: Partial<ExportOptions>) => void;
  onExport: (format: "html" | "pdf") => void;
  exporting: "html" | "pdf" | null;
}

const REPORT_DETAIL_TOGGLES: {
  key: keyof NormalizedExportOptions;
  label: string;
}[] = [
  { key: "showLogo", label: "Logo" },
  { key: "showSenderDetails", label: "From (Sender)" },
  { key: "showClientDetails", label: "Bill To (Client)" },
  { key: "showInvoiceNumber", label: "Invoice #" },
  { key: "showInvoiceDate", label: "Invoice Date" },
  { key: "showDueDate", label: "Due Date" },
  { key: "showServicePeriod", label: "Service Period" },
  { key: "showBillingCycle", label: "Billing Cycle" },
  { key: "showPoNumber", label: "PO / Ref #" },
  { key: "showStatusBadge", label: "Status Badge" },
  { key: "showCostBreakdown", label: "Cost Breakdown" },
  { key: "showTaskAssets", label: "Asset Links" },
  { key: "showPaymentDetails", label: "Payment Details" },
  { key: "showNotes", label: "Notes & Terms" },
];

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  open,
  onClose,
  bill,
  settings,
  clientSnapshotOutdated = false,
  onSyncClient,
  onUpdateExportOptions,
  onExport,
  exporting,
}) => {
  const [logoDataUri, setLogoDataUri] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    if (!settings.logoPath) {
      setLogoDataUri(null);
      return;
    }
    backendService.readLogoDataUri(settings.logoPath).then((uri) => {
      if (active) setLogoDataUri(uri);
    });
    return () => {
      active = false;
    };
  }, [open, settings.logoPath]);

  const exportOpts = useMemo(
    () => normalizeExportOptions(settings.exportOptions),
    [settings.exportOptions]
  );

  const html = useMemo(() => {
    if (!open) return "";
    return generateBillHtml(bill, settings, logoDataUri);
  }, [open, bill, settings, logoDataUri]);

  const pdfFileName = buildSmartExportFilename(bill, "pdf");

  return (
    <OrvenDialog
      open={open}
      onClose={onClose}
      title="Live Invoice Preview"
      subtitle={`Exact rendered HTML & PDF layout (${pdfFileName})`}
      icon={<Eye className="w-4 h-4" />}
      maxWidthClass="max-w-5xl"
      headerBadge={
        <StatusPill tone="neutral">
          <span className="tabular-nums text-xs">
            {bill.invoiceNumber || "Draft"}
          </span>
        </StatusPill>
      }
      footerLeft={
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs<ExportThemeStyle>
            size="sm"
            value={exportOpts.themeStyle}
            onChange={(val) => onUpdateExportOptions({ themeStyle: val })}
            options={[
              { value: "modern", label: "Modern" },
              { value: "minimalist", label: "Minimalist" },
              { value: "corporate", label: "Corporate" },
            ]}
            ariaLabel="Invoice export style"
          />
          <ActionButton
            variant={showControls ? "emerald" : "glass"}
            size="sm"
            tooltip="Show or hide individual sections and metadata fields"
            onClick={() => setShowControls((v) => !v)}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Report Fields</span>
          </ActionButton>
        </div>
      }
      footerRight={
        <>
          <ActionButton
            variant="glass"
            size="md"
            disabled={exporting !== null}
            tooltip="Export self-contained HTML invoice"
            onClick={() => onExport("html")}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>{exporting === "html" ? "Exporting..." : "Export HTML"}</span>
          </ActionButton>
          <ActionButton
            variant="pearl"
            size="md"
            disabled={exporting !== null}
            tooltip="Export print-ready vector PDF invoice"
            onClick={() => onExport("pdf")}
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{exporting === "pdf" ? "Generating..." : "Export PDF"}</span>
          </ActionButton>
        </>
      }
    >
      <div className="space-y-3">
        <OrvenCollapse open={Boolean(clientSnapshotOutdated && onSyncClient)}>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-400/[0.08] text-xs text-amber-800 dark:text-amber-200">
            <span>
              This invoice uses an older snapshot of {bill.client?.name || "the client"}. Newer
              details (address, email, phone, etc.) are saved in Clients.
            </span>
            <ActionButton variant="glass" size="sm" onClick={onSyncClient}>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Use latest client details</span>
            </ActionButton>
          </div>
        </OrvenCollapse>
        <OrvenCollapse open={showControls}>
          <div className="orven-subpanel rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                Visible Details in Exported Report
              </span>
              <span className="text-xs text-slate-400 dark:text-zinc-500">
                Saved to Export Preferences
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {REPORT_DETAIL_TOGGLES.map((item) => {
                const checked = Boolean(exportOpts[item.key]);
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/70 dark:bg-white/[0.03] min-w-0"
                  >
                    <span className="text-[0.6875rem] font-medium text-slate-700 dark:text-zinc-300 truncate" title={item.label}>
                      {item.label}
                    </span>
                    <OrvenSwitch
                      checked={checked}
                      ariaLabel={`Toggle ${item.label}`}
                      onCheckedChange={(val) =>
                        onUpdateExportOptions({ [item.key]: val })
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </OrvenCollapse>

        <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-white/[0.08] bg-white shadow-inner">
          <iframe
            title="Invoice Preview"
            srcDoc={html}
            className="w-full h-[min(64dvh,44rem)] min-h-[20rem] bg-white"
            sandbox=""
          />
        </div>
      </div>
    </OrvenDialog>
  );
};

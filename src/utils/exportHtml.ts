import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Bill,
  ClientSnapshot,
  ExportThemeStyle,
  SenderProfile,
  Settings,
  computeBillTotals,
  computeTaskTotal,
} from "../types";
import {
  formatDateLong,
  formatDateRange,
  formatDateShort,
  getBillingCycleLabel,
} from "./billingDates";
import {
  buildSmartExportFilename,
  formatCurrencyAmount,
  getBillCurrencySymbol,
  getEffectiveInvoiceStatus,
  getInvoiceStatusMeta,
  hasClientContent,
  hasSenderProfileContent,
  normalizeExportOptions,
  normalizeSenderProfile,
} from "./invoiceMeta";
import { sanitizeExternalUrl } from "./sanitize";
import { renderRichDescriptionHtml } from "./richMarkdown";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMultilineHtml(text: string): string {
  return escapeHtml(text.trim()).replace(/\r?\n/g, "<br/>");
}

/** Plain-text lines for the sender ("From") block, in display order. */
function getSenderLines(sender: SenderProfile): string[] {
  return [
    sender.contactName,
    sender.address,
    sender.email,
    sender.phone,
    sender.website,
    sender.taxId ? `Tax ID: ${sender.taxId}` : "",
  ]
    .map((l) => (l || "").trim())
    .filter(Boolean);
}

/** Plain-text lines for the client ("Bill To") block, in display order. */
function getClientLines(client: ClientSnapshot): string[] {
  const attn = (client.contactName || "").trim();
  const showAttn =
    attn && attn.toLowerCase() !== (client.name || "").trim().toLowerCase();
  return [
    showAttn ? `Attn: ${attn}` : "",
    client.address,
    client.email,
    client.phone,
    client.taxId ? `Tax ID: ${client.taxId}` : "",
  ]
    .map((l) => (l || "").trim())
    .filter(Boolean);
}

/**
 * Show the bill title as a "subject" line only when it carries information that
 * isn't already on the invoice (i.e. a custom title, not the auto-linked
 * "Invoice INV-0001 - Client" pattern).
 */
function getInvoiceSubject(bill: Bill): string {
  const title = (bill.title || "").trim();
  if (!title) return "";
  if (bill.titleCustomized === true) return title;
  if (bill.invoiceNumber && title.includes(bill.invoiceNumber.trim())) return "";
  return title;
}

function getThemeStyles(themeStyle: ExportThemeStyle): string {
  const commonStyles = `
    @page { size: A4; margin: 16mm 15mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; }
    body {
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      font-variant-numeric: tabular-nums;
      line-height: 1.5;
      font-size: 13px;
      background: #fff;
    }
    .invoice { max-width: 800px; margin: 0 auto; padding: 44px 40px; }
    p { margin: 0; }
    a { overflow-wrap: anywhere; word-break: normal; }

    /* Header: sender on the left, document title on the right */
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 32px;
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    .brand { flex: 1 1 auto; min-width: 0; }
    .logo { margin-bottom: 14px; }
    .logo img { max-height: 52px; max-width: 200px; object-fit: contain; display: block; }
    .sender-name { font-size: 15px; font-weight: 700; margin-bottom: 2px; }
    .sender-line { font-size: 12.5px; }
    .title-block { flex: 0 0 auto; text-align: right; }
    .doc-title { margin: 0; line-height: 1.1; }
    .doc-number { margin-top: 6px; font-size: 13.5px; font-weight: 600; }
    .status-badge {
      display: inline-block;
      margin-top: 10px;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
    }
    .status-paid { background: #dcfce7; color: #15803d; }
    .status-sent { background: #e0f2fe; color: #0369a1; }
    .status-overdue { background: #ffe4e6; color: #be123c; }
    .status-void { background: #fef3c7; color: #b45309; }
    .status-draft { background: #f1f5f9; color: #475569; }

    /* Bill To + invoice details */
    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 32px;
      margin-bottom: 30px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .info-row.meta-only { justify-content: flex-end; }
    .bill-to { flex: 1 1 auto; min-width: 0; max-width: 360px; }
    .section-label { font-size: 11.5px; font-weight: 600; margin-bottom: 6px; }
    .client-name { font-size: 15px; font-weight: 700; margin-bottom: 2px; }
    .client-line { font-size: 12.5px; }
    .meta-table { flex: 0 0 auto; border-collapse: collapse; }
    .meta-table td { padding: 3px 0; font-size: 12.5px; vertical-align: top; white-space: nowrap; }
    .meta-table td.meta-label { padding-right: 24px; }
    .meta-table td.meta-value { text-align: right; font-weight: 600; }

    .subject { margin-bottom: 18px; font-size: 13px; }
    .subject strong { font-weight: 600; }

    /* Line items */
    .items { width: 100%; border-collapse: collapse; }
    .items > thead { display: table-header-group; }
    .items > thead > tr > th {
      text-align: left;
      font-size: 11.5px;
      font-weight: 600;
      padding: 9px 10px;
      white-space: nowrap;
    }
    .items > tbody > tr > td { padding: 5px 10px; font-size: 12.5px; vertical-align: top; }
    .items .num { text-align: right; white-space: nowrap; }
    .items .col-rate { width: 16%; }
    .items .col-qty { width: 12%; }
    .items .col-amount { width: 18%; }
    .item-group { break-inside: avoid; page-break-inside: avoid; }
    .item-group > tr.group-head > td { padding-top: 16px; padding-bottom: 4px; }
    .item-group > tr.group-head.no-breakdown > td { padding-bottom: 14px; }
    .group-name { font-size: 13.5px; font-weight: 700; }
    .group-desc { margin-top: 4px; font-size: 12px; line-height: 1.55; }
    .group-desc p { margin: 0 0 4px 0; }
    .group-desc p:last-child { margin-bottom: 0; }
    .group-desc h1, .group-desc h2, .group-desc h3 { margin: 6px 0 3px 0; font-weight: 700; line-height: 1.3; }
    .group-desc h1 { font-size: 13.5px; }
    .group-desc h2 { font-size: 13px; }
    .group-desc h3 { font-size: 12.5px; }
    .group-desc ul, .group-desc ol { margin: 3px 0 5px 0; padding-left: 18px; }
    .group-desc ul[data-checked] { list-style: none; padding-left: 2px; }
    .group-desc ul[data-checked="true"] li::before { content: "☑ "; font-weight: 700; }
    .group-desc ul[data-checked="false"] li::before { content: "☐ "; }
    .group-desc blockquote { margin: 4px 0; padding-left: 10px; border-left: 2.5px solid #cbd5e1; opacity: 0.9; }
    .group-desc code { padding: 1px 4px; border-radius: 3px; background: #f1f5f9; font-size: 11px; }
    .group-desc pre { margin: 4px 0; padding: 7px 9px; border-radius: 5px; background: #f1f5f9; font-size: 11px; overflow-x: auto; white-space: pre-wrap; }
    .group-desc hr { border: 0; border-top: 1px solid #e2e8f0; margin: 6px 0; }
    .group-desc a { text-decoration: underline; text-underline-offset: 2px; }
    .group-desc table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0;
      font-size: 11.8px;
      line-height: 1.45;
      border: 1px solid #e2e8f0;
      background: #ffffff;
    }
    .group-desc th {
      text-align: left;
      font-size: 11px;
      font-weight: 600;
      padding: 6px 10px;
      background: #f8fafc;
      color: #334155;
      border-bottom: 1px solid #cbd5e1;
      white-space: normal;
    }
    .group-desc td {
      padding: 5.5px 10px;
      font-size: 11.8px;
      color: #334155;
      vertical-align: top;
      border-bottom: 1px solid #eef2f6;
      background: transparent;
    }
    .group-desc tbody tr:last-child td { border-bottom: none; }
    .group-desc th[align="center"], .group-desc td[align="center"] { text-align: center; }
    .group-desc th[align="right"], .group-desc td[align="right"] { text-align: right; }

    /* Standout Deliverable Attachment Links */
    .group-assets {
      margin-top: 10px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .assets-label {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-right: 2px;
    }
    .asset-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.25;
      text-decoration: none;
      word-break: break-word;
    }
    .asset-chip svg {
      width: 12px;
      height: 12px;
      flex: 0 0 auto;
    }
    .asset-chip .asset-arrow {
      width: 11px;
      height: 11px;
      opacity: 0.72;
    }
    .item-group > tr.line > td.line-label { padding-left: 22px; }
    .item-group > tr.line:last-child > td { padding-bottom: 14px; }
    .item-group > tr.group-subtotal > td { padding-top: 4px; padding-bottom: 14px; font-size: 12px; }
    .item-group > tr.group-subtotal > td.num { font-weight: 600; }

    /* Totals */
    .summary-wrap {
      display: flex;
      justify-content: flex-end;
      margin-top: 22px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .summary-table { width: 300px; max-width: 100%; border-collapse: collapse; }
    .summary-table td { padding: 5px 0; font-size: 13px; }
    .summary-table td.sum-val { text-align: right; font-weight: 600; white-space: nowrap; }
    .summary-table tr.sum-grand td { font-size: 16px; font-weight: 700; }

    /* Payment details & notes */
    .footer-section {
      margin-top: 40px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 32px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .footer-section.single-col { grid-template-columns: minmax(0, 1fr); }
    .footer-title { font-size: 11.5px; font-weight: 600; margin-bottom: 6px; }
    .footer-body { font-size: 12.5px; white-space: pre-line; margin: 0; }

    @media print {
      .invoice { max-width: none; padding: 0; }
    }
    @media (max-width: 640px) {
      .invoice { padding: 28px 20px; }
      .doc-header, .info-row { flex-direction: column; }
      .title-block { text-align: left; }
      .meta-table { width: 100%; }
      .footer-section { grid-template-columns: 1fr; }
    }
  `;

  switch (themeStyle) {
    case "minimalist":
      return (
        commonStyles +
        `
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; }
        .doc-header { border-bottom: 1px solid #e5e7eb; }
        .sender-line { color: #4b5563; }
        .doc-title { font-size: 26px; font-weight: 600; letter-spacing: -0.015em; color: #111827; }
        .doc-number { color: #6b7280; font-weight: 500; }
        .section-label { color: #6b7280; }
        .client-line { color: #4b5563; }
        .meta-table td.meta-label { color: #6b7280; }
        .meta-table td.meta-value { color: #111827; font-weight: 500; }
        .subject { color: #374151; }
        .items > thead > tr > th { color: #6b7280; border-bottom: 1px solid #d1d5db; }
        .items > thead > tr > th:first-child, .items > tbody > tr > td:first-child { padding-left: 0; }
        .items > thead > tr > th:last-child, .items > tbody > tr > td:last-child { padding-right: 0; }
        .item-group > tr.line > td.line-label { padding-left: 14px; }
        .item-group + .item-group > tr.group-head > td { border-top: 1px solid #f3f4f6; }
        .group-name { font-weight: 600; color: #111827; }
        .group-desc { color: #6b7280; }
        .group-desc table { border-color: #e5e7eb; }
        .group-desc th { background: #f9fafb; color: #374151; border-bottom-color: #d1d5db; }
        .group-desc td { color: #374151; border-bottom-color: #f3f4f6; }
        .assets-label { color: #4b5563; }
        .asset-chip { background: #f8fafc; color: #111827; border: 1px solid #cbd5e1; border-radius: 5px; }
        .asset-chip:hover { background: #f1f5f9; border-color: #94a3b8; }
        .items > tbody > tr > td { color: #1f2937; }
        .item-group > tr.group-subtotal > td { color: #6b7280; }
        .summary-table td { color: #4b5563; }
        .summary-table td.sum-val { color: #111827; }
        .summary-table tr.sum-grand td { color: #111827; border-top: 2px solid #111827; padding-top: 12px; }
        .footer-section { padding-top: 20px; border-top: 1px solid #e5e7eb; }
        .footer-title { color: #6b7280; }
        .footer-body { color: #374151; }
        a { color: #111827; }
      `
      );
    case "corporate":
      return (
        commonStyles +
        `
        body { font-family: "Segoe UI", Arial, Helvetica, sans-serif; color: #1f2937; }
        .doc-header { border-bottom: 3px solid #1e3a5f; }
        .sender-name { color: #1e3a5f; }
        .sender-line { color: #4b5563; }
        .doc-title { font-size: 30px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #1e3a5f; }
        .doc-number { color: #374151; }
        .status-badge { border-radius: 3px; }
        .section-label { color: #1e3a5f; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10.5px; font-weight: 700; padding-bottom: 5px; border-bottom: 1px solid #d5dbe3; margin-bottom: 8px; }
        .client-name { color: #111827; }
        .client-line { color: #4b5563; }
        .meta-table { min-width: 270px; border: 1px solid #d5dbe3; }
        .meta-table td { padding: 6px 12px; border-bottom: 1px solid #e5e9ef; }
        .meta-table tr:last-child td { border-bottom: none; }
        .meta-table td.meta-label { background: #f4f6f9; color: #1e3a5f; font-weight: 600; font-size: 11.5px; }
        .meta-table td.meta-value { color: #111827; }
        .subject { color: #374151; padding: 8px 12px; background: #f4f6f9; border-left: 3px solid #1e3a5f; }
        .items > thead > tr > th { background: #1e3a5f; color: #ffffff; text-transform: uppercase; letter-spacing: 0.06em; font-size: 10.5px; }
        .item-group > tr.group-head > td { background: #f4f6f9; border-top: 1px solid #d5dbe3; padding-top: 9px; padding-bottom: 9px; }
        .item-group > tr.group-head.no-breakdown > td { padding-bottom: 9px; }
        .item-group > tr.group-head + tr.line > td { padding-top: 8px; }
        .item-group > tr.line:last-child > td { padding-bottom: 10px; }
        .item-group > tr.group-subtotal > td { padding-bottom: 10px; color: #4b5563; }
        .group-name { color: #1e3a5f; }
        .group-desc { color: #4b5563; }
        .group-desc table { border-color: #d5dbe3; background: #ffffff; }
        .group-desc th { background: #eef2f7; color: #1e3a5f; border-bottom-color: #c7d2e0; }
        .group-desc td { color: #374151; border-bottom-color: #e5e9ef; }
        .assets-label { color: #1e3a5f; }
        .asset-chip { background: #eef2f7; color: #1e3a5f; border: 1px solid #c7d2e0; border-left: 3px solid #1e3a5f; border-radius: 3px; }
        .asset-chip:hover { background: #e2e8f0; }
        .items > tbody > tr > td { color: #1f2937; }
        .items { border-bottom: 2px solid #1e3a5f; }
        .summary-table td { padding: 6px 12px; color: #374151; }
        .summary-table td.sum-val { color: #111827; }
        .summary-table tr.sum-grand td { background: #1e3a5f; color: #ffffff; padding-top: 10px; padding-bottom: 10px; }
        .footer-section { padding-top: 20px; border-top: 1px solid #d5dbe3; }
        .footer-title { color: #1e3a5f; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10.5px; font-weight: 700; }
        .footer-body { color: #374151; }
        a { color: #1e3a5f; }
      `
      );
    case "modern":
    default:
      return (
        commonStyles +
        `
        body { font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; color: #0f172a; }
        .invoice { border-top: 5px solid #059669; }
        .doc-header { border-bottom: 1px solid #e2e8f0; }
        .sender-name { color: #0f172a; }
        .sender-line { color: #475569; }
        .doc-title { font-size: 32px; font-weight: 700; letter-spacing: -0.025em; color: #0f172a; }
        .doc-number { color: #059669; }
        .section-label { color: #059669; }
        .client-name { color: #0f172a; }
        .client-line { color: #475569; }
        .meta-table td.meta-label { color: #64748b; }
        .meta-table td.meta-value { color: #0f172a; }
        .subject { color: #334155; }
        .items > thead > tr > th { background: #f1f5f9; color: #475569; }
        .items > thead > tr > th:first-child { border-radius: 8px 0 0 8px; }
        .items > thead > tr > th:last-child { border-radius: 0 8px 8px 0; }
        .item-group + .item-group > tr.group-head > td { border-top: 1px solid #eef2f6; }
        .group-name { color: #0f172a; }
        .group-desc { color: #64748b; }
        .group-desc blockquote { border-left-color: #10b981; }
        .group-desc table { border-color: #e2e8f0; }
        .group-desc th { background: #f8fafc; color: #0f172a; border-bottom-color: #cbd5e1; }
        .group-desc td { color: #334155; border-bottom-color: #f1f5f9; }
        .assets-label { color: #059669; }
        .asset-chip { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; border-radius: 6px; }
        .asset-chip:hover { background: #d1fae5; border-color: #6ee7b7; }
        .items > tbody > tr > td { color: #334155; }
        .item-group > tr.group-subtotal > td { color: #64748b; }
        .item-group > tr.group-subtotal > td.num { color: #0f172a; }
        .summary-table { border-collapse: separate; border-spacing: 0; }
        .summary-table td { padding: 5px 14px; color: #475569; }
        .summary-table td.sum-val { color: #0f172a; }
        .summary-table tr.sum-grand td { background: #ecfdf5; color: #065f46; padding-top: 11px; padding-bottom: 11px; }
        .summary-table tr.sum-grand td:first-child { border-radius: 10px 0 0 10px; }
        .summary-table tr.sum-grand td:last-child { border-radius: 0 10px 10px 0; }
        .footer-title { color: #059669; }
        .footer-body { color: #475569; }
        a { color: #059669; }
        @media print { .invoice { border-top: none; } }
      `
      );
  }
}

export function generateBillHtml(
  bill: Bill,
  settings: Settings,
  logoDataUri: string | null
): string {
  const opts = normalizeExportOptions(settings.exportOptions);
  const currency = getBillCurrencySymbol(bill, settings);
  const sender = normalizeSenderProfile(settings.senderProfile);
  const totals = computeBillTotals(bill);
  const effectiveStatus = getEffectiveInvoiceStatus(bill);
  const statusMeta = getInvoiceStatusMeta(effectiveStatus);
  const money = (n: number) => escapeHtml(formatCurrencyAmount(n, currency));

  const logoHtml =
    opts.showLogo && logoDataUri
      ? `<div class="logo"><img src="${logoDataUri}" alt="Logo" /></div>`
      : "";

  const statusBadgeHtml =
    opts.showStatusBadge && bill.status && effectiveStatus !== "draft"
      ? `<div><span class="status-badge status-${effectiveStatus}">${escapeHtml(
          statusMeta.label
        )}</span></div>`
      : "";

  // ---- Header: From (sender) + document title ----
  const showFrom = opts.showSenderDetails && hasSenderProfileContent(sender);
  const senderHtml = showFrom
    ? `${sender.name ? `<div class="sender-name">${escapeHtml(sender.name)}</div>` : ""}
       ${getSenderLines(sender)
         .map((l) => `<div class="sender-line">${formatMultilineHtml(l)}</div>`)
         .join("")}`
    : "";

  const invoiceNumberHtml =
    opts.showInvoiceNumber && bill.invoiceNumber?.trim()
      ? `<div class="doc-number">${escapeHtml(bill.invoiceNumber.trim())}</div>`
      : "";

  // ---- Invoice details (meta) ----
  const metaRows: { label: string; value: string }[] = [];
  if (opts.showInvoiceDate && bill.date) {
    metaRows.push({ label: "Invoice Date", value: formatDateLong(bill.date) });
  }
  if (opts.showDueDate && bill.dueDate) {
    metaRows.push({ label: "Due Date", value: formatDateLong(bill.dueDate) });
  }
  if (opts.showServicePeriod && bill.periodStart && bill.periodEnd) {
    metaRows.push({
      label: "Service Period",
      value: formatDateRange(bill.periodStart, bill.periodEnd, "short"),
    });
  }
  if (opts.showBillingCycle && bill.billingCycle) {
    metaRows.push({
      label: "Billing Cycle",
      value: getBillingCycleLabel(bill.billingCycle),
    });
  }
  if (opts.showPoNumber && bill.poNumber?.trim()) {
    metaRows.push({ label: "PO / Ref #", value: bill.poNumber.trim() });
  }

  const metaTableHtml =
    metaRows.length > 0
      ? `<table class="meta-table"><tbody>${metaRows
          .map(
            (r) =>
              `<tr><td class="meta-label">${escapeHtml(r.label)}</td><td class="meta-value">${escapeHtml(
                r.value
              )}</td></tr>`
          )
          .join("")}</tbody></table>`
      : "";

  // ---- Bill To ----
  const showTo = opts.showClientDetails && hasClientContent(bill.client);
  const billToHtml =
    showTo && bill.client
      ? `<div class="bill-to">
          <div class="section-label">Bill To</div>
          ${bill.client.name ? `<div class="client-name">${escapeHtml(bill.client.name)}</div>` : ""}
          ${getClientLines(bill.client)
            .map((l) => `<div class="client-line">${formatMultilineHtml(l)}</div>`)
            .join("")}
        </div>`
      : "";

  const infoRowHtml =
    billToHtml || metaTableHtml
      ? `<section class="info-row${billToHtml ? "" : " meta-only"}">${billToHtml}${metaTableHtml}</section>`
      : "";

  const subject = getInvoiceSubject(bill);
  const subjectHtml = subject
    ? `<div class="subject"><strong>Subject:</strong> ${escapeHtml(subject)}</div>`
    : "";

  // ---- Line items: one table, grouped by task ----
  const showBreakdown = opts.showCostBreakdown;
  const groupsHtml = (bill.tasks || [])
    .map((task) => {
      const taskTotal = computeTaskTotal(task);
      const costs = task.costs || [];
      const hasLines = showBreakdown && costs.length > 0;

      const paperclipSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;
      const arrowSvg = `<svg class="asset-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`;

      const assetChips: string[] = [];
      if (opts.showTaskAssets) {
        for (const a of task.assets || []) {
          const safeHref = sanitizeExternalUrl(a.url);
          const label = escapeHtml((a.name || a.url || "").trim());
          if (!label) continue;
          assetChips.push(
            safeHref
              ? `<a class="asset-chip" href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${paperclipSvg}<span>${label}</span>${arrowSvg}</a>`
              : `<span class="asset-chip">${paperclipSvg}<span>${label}</span></span>`
          );
        }
      }

      const descHtml = task.description
        ? renderRichDescriptionHtml(task.description)
        : "";
      const headInner = `
        <div class="group-name">${escapeHtml(task.name || "Untitled Task")}</div>
        ${descHtml && descHtml.replace(/<[^>]*>/g, "").trim() ? `<div class="group-desc">${descHtml}</div>` : ""}
        ${
          assetChips.length
            ? `<div class="group-assets"><span class="assets-label">Attachments</span>${assetChips.join("")}</div>`
            : ""
        }`;

      if (!hasLines) {
        return `<tbody class="item-group">
          <tr class="group-head no-breakdown">
            <td colspan="${showBreakdown ? 3 : 1}">${headInner}</td>
            <td class="num" style="font-weight:600;">${money(taskTotal)}</td>
          </tr>
        </tbody>`;
      }

      const linesHtml = costs
        .map((cost) => {
          const lineTotal = (cost.quantity || 0) * (cost.unitCost || 0);
          const qtyDisplay = cost.unit
            ? `${cost.quantity} ${cost.unit}`
            : String(cost.quantity);
          return `<tr class="line">
            <td class="line-label">${escapeHtml(cost.label || "Item")}</td>
            <td class="num">${money(cost.unitCost || 0)}</td>
            <td class="num">${escapeHtml(qtyDisplay)}</td>
            <td class="num">${money(lineTotal)}</td>
          </tr>`;
        })
        .join("");

      const subtotalHtml =
        costs.length > 1
          ? `<tr class="group-subtotal"><td colspan="3" class="num">Subtotal</td><td class="num">${money(
              taskTotal
            )}</td></tr>`
          : "";

      return `<tbody class="item-group">
        <tr class="group-head"><td colspan="4">${headInner}</td></tr>
        ${linesHtml}
        ${subtotalHtml}
      </tbody>`;
    })
    .join("");

  const itemsHeadHtml = showBreakdown
    ? `<tr>
        <th>Description</th>
        <th class="num col-rate">Rate</th>
        <th class="num col-qty">Qty</th>
        <th class="num col-amount">Amount</th>
      </tr>`
    : `<tr><th>Description</th><th class="num col-amount">Amount</th></tr>`;

  const itemsHtml = groupsHtml
    ? `<table class="items"><thead>${itemsHeadHtml}</thead>${groupsHtml}</table>`
    : "";

  // ---- Totals ----
  const summaryRows: string[] = [];
  const hasAdjustments = totals.discountAmount > 0 || totals.taxAmount > 0;
  if (hasAdjustments) {
    summaryRows.push(
      `<tr><td>Subtotal</td><td class="sum-val">${money(totals.subtotal)}</td></tr>`
    );
  }
  if (totals.discountAmount > 0) {
    const discLabel =
      bill.discountType === "fixed"
        ? "Discount"
        : `Discount (${bill.discountValue || 0}%)`;
    summaryRows.push(
      `<tr><td>${escapeHtml(discLabel)}</td><td class="sum-val">-${money(
        totals.discountAmount
      )}</td></tr>`
    );
  }
  if (totals.taxAmount > 0) {
    const taxTitle = `${bill.taxLabel?.trim() || "Tax"} (${bill.taxRate || 0}%)`;
    summaryRows.push(
      `<tr><td>${escapeHtml(taxTitle)}</td><td class="sum-val">${money(
        totals.taxAmount
      )}</td></tr>`
    );
  }
  const grandLabel = effectiveStatus === "paid" ? "Total Paid" : "Amount Due";
  summaryRows.push(
    `<tr class="sum-grand"><td>${escapeHtml(grandLabel)}</td><td class="sum-val">${money(
      totals.grandTotal
    )}</td></tr>`
  );

  // ---- Payment Instructions & Notes ----
  const showPayment =
    opts.showPaymentDetails && Boolean(bill.paymentInstructions?.trim());
  const showNotes = opts.showNotes && Boolean(bill.notes?.trim());

  const footerHtml =
    showPayment || showNotes
      ? `<div class="footer-section${showPayment && showNotes ? "" : " single-col"}">
          ${
            showPayment
              ? `<div>
                  <div class="footer-title">Payment Details</div>
                  <p class="footer-body">${escapeHtml(bill.paymentInstructions!.trim())}</p>
                </div>`
              : ""
          }
          ${
            showNotes
              ? `<div>
                  <div class="footer-title">Notes &amp; Terms</div>
                  <p class="footer-body">${escapeHtml(bill.notes!.trim())}</p>
                </div>`
              : ""
          }
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(bill.title || "Invoice")}</title>
    <style>
      ${getThemeStyles(opts.themeStyle)}
    </style>
  </head>
  <body>
    <div class="invoice">
      <header class="doc-header">
        <div class="brand">
          ${logoHtml}
          ${senderHtml}
        </div>
        <div class="title-block">
          <h1 class="doc-title">Invoice</h1>
          ${invoiceNumberHtml}
          ${statusBadgeHtml}
        </div>
      </header>
      ${infoRowHtml}
      ${subjectHtml}
      ${itemsHtml}
      <div class="summary-wrap">
        <table class="summary-table">
          <tbody>${summaryRows.join("")}</tbody>
        </table>
      </div>
      ${footerHtml}
    </div>
  </body>
</html>`;
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<\/t[hd]>\s*<t[hd][^>]*>/gi, "  |  ")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Pure-JS fallback PDF exporter using jsPDF + autoTable when headless browser PDF printing isn't available.
 * Mirrors the HTML layout: sender + "Invoice" header, Bill To + details row, grouped line items, totals.
 */
export function exportBillToJsPdf(
  bill: Bill,
  settings: Settings,
  logoDataUri: string | null
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const opts = normalizeExportOptions(settings.exportOptions);
  const sym = getBillCurrencySymbol(bill, settings).replace("₹", "Rs. ");
  const sender = normalizeSenderProfile(settings.senderProfile);
  const totals = computeBillTotals(bill);
  const effectiveStatus = getEffectiveInvoiceStatus(bill);

  const LEFT = 15;
  const RIGHT = 195;
  const LINE = 4.6;

  // ---- Header left: logo + sender ----
  let leftY = 18;
  if (
    opts.showLogo &&
    logoDataUri &&
    (logoDataUri.startsWith("data:image/png") ||
      logoDataUri.startsWith("data:image/jpeg"))
  ) {
    try {
      const fmt = logoDataUri.startsWith("data:image/png") ? "PNG" : "JPEG";
      doc.addImage(logoDataUri, fmt, LEFT, 12, 26, 11, undefined, "FAST");
      leftY = 30;
    } catch {
      // ignore unsupported logo format in jsPDF fallback
    }
  }

  if (opts.showSenderDetails && hasSenderProfileContent(sender)) {
    if (sender.name) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(sender.name, LEFT, leftY);
      leftY += 5.2;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    for (const line of getSenderLines(sender)) {
      const wrapped = doc.splitTextToSize(line, 95) as string[];
      doc.text(wrapped, LEFT, leftY);
      leftY += wrapped.length * LINE;
    }
  }

  // ---- Header right: title + number ----
  let rightY = 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text("Invoice", RIGHT, rightY, { align: "right" });
  rightY += 7;
  if (opts.showInvoiceNumber && bill.invoiceNumber?.trim()) {
    doc.setFontSize(10);
    doc.setTextColor(5, 150, 105);
    doc.text(bill.invoiceNumber.trim(), RIGHT, rightY, { align: "right" });
    rightY += 5;
  }

  let nextY = Math.max(leftY, rightY) + 3;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(LEFT, nextY, RIGHT, nextY);
  nextY += 8;

  // ---- Bill To (left) + details (right) ----
  const metaRows: [string, string][] = [];
  if (opts.showInvoiceDate && bill.date) {
    metaRows.push(["Invoice Date", formatDateShort(bill.date)]);
  }
  if (opts.showDueDate && bill.dueDate) {
    metaRows.push(["Due Date", formatDateShort(bill.dueDate)]);
  }
  if (opts.showServicePeriod && bill.periodStart && bill.periodEnd) {
    metaRows.push([
      "Service Period",
      formatDateRange(bill.periodStart, bill.periodEnd, "short").replace(/–/g, "-"),
    ]);
  }
  if (opts.showBillingCycle && bill.billingCycle) {
    metaRows.push(["Billing Cycle", getBillingCycleLabel(bill.billingCycle)]);
  }
  if (opts.showPoNumber && bill.poNumber?.trim()) {
    metaRows.push(["PO / Ref #", bill.poNumber.trim()]);
  }

  let toEndY = nextY;
  if (opts.showClientDetails && hasClientContent(bill.client) && bill.client) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(5, 150, 105);
    doc.text("Bill To", LEFT, toEndY);
    toEndY += 5;
    if (bill.client.name) {
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(bill.client.name, LEFT, toEndY);
      toEndY += 5.2;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    for (const line of getClientLines(bill.client)) {
      const wrapped = doc.splitTextToSize(line, 90) as string[];
      doc.text(wrapped, LEFT, toEndY);
      toEndY += wrapped.length * LINE;
    }
  }

  let metaEndY = nextY;
  doc.setFontSize(9);
  for (const [label, val] of metaRows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(label, 132, metaEndY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(val, RIGHT, metaEndY, { align: "right" });
    metaEndY += 5;
  }

  nextY = Math.max(toEndY, metaEndY) + 6;

  const subject = getInvoiceSubject(bill);
  if (subject) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const wrapped = doc.splitTextToSize(`Subject: ${subject}`, RIGHT - LEFT) as string[];
    doc.text(wrapped, LEFT, nextY);
    nextY += wrapped.length * LINE + 3;
  }

  // ---- Grouped line items in a single table ----
  type Row = (string | { content: string; colSpan?: number; styles?: Record<string, unknown> })[];
  const body: Row[] = [];
  for (const task of bill.tasks) {
    const taskTotal = computeTaskTotal(task);
    const plainDesc = stripHtmlToPlainText(task.description || "");
    const assetSummary =
      opts.showTaskAssets && (task.assets || []).length > 0
        ? `Attachments: ${(task.assets || [])
            .map((a) => (a.name && a.url ? `${a.name} (${a.url})` : a.name || a.url))
            .filter(Boolean)
            .join("  |  ")}`
        : "";
    const headParts = [task.name || "Untitled Task", plainDesc, assetSummary].filter(Boolean);
    const headText = headParts.join("\n");
    const hasLines = opts.showCostBreakdown && task.costs.length > 0;
    if (!hasLines) {
      body.push([
        { content: headText, colSpan: 3, styles: { fontStyle: "bold" } },
        { content: formatCurrencyAmount(taskTotal, sym), styles: { halign: "right", fontStyle: "bold" } },
      ]);
      continue;
    }
    body.push([
      { content: headText, colSpan: 4, styles: { fontStyle: "bold", textColor: [15, 23, 42] } },
    ]);
    for (const c of task.costs) {
      body.push([
        `    ${c.label || "Item"}`,
        formatCurrencyAmount(c.unitCost, sym),
        c.unit ? `${c.quantity} ${c.unit}` : String(c.quantity),
        formatCurrencyAmount(c.unitCost * c.quantity, sym),
      ]);
    }
    if (task.costs.length > 1) {
      body.push([
        { content: "Subtotal", colSpan: 3, styles: { halign: "right", textColor: [100, 116, 139] } },
        { content: formatCurrencyAmount(taskTotal, sym), styles: { halign: "right", fontStyle: "bold" } },
      ]);
    }
  }

  if (body.length > 0) {
    autoTable(doc, {
      startY: nextY,
      margin: { left: LEFT, right: 210 - RIGHT },
      head: [["Description", "Rate", "Qty", "Amount"]],
      body,
      theme: "plain",
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [71, 85, 105],
        fontSize: 8.5,
        fontStyle: "bold",
      },
      bodyStyles: {
        fontSize: 8.8,
        textColor: [51, 65, 85],
        cellPadding: { top: 1.6, bottom: 1.6, left: 2.5, right: 2.5 },
      },
      columnStyles: {
        1: { halign: "right", cellWidth: 28 },
        2: { halign: "right", cellWidth: 22 },
        3: { halign: "right", cellWidth: 30 },
      },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index > 0) {
          data.cell.styles.halign = "right";
        }
      },
    });
    const lastY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY || nextY + 20;
    nextY = lastY + 8;
  }

  // ---- Summary block ----
  if (nextY > 250) {
    doc.addPage();
    nextY = 20;
  }

  doc.setFontSize(9.5);
  const summaryLine = (label: string, value: string) => {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(label, 140, nextY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(value, RIGHT, nextY, { align: "right" });
    nextY += 5.5;
  };
  if (totals.discountAmount > 0 || totals.taxAmount > 0) {
    summaryLine("Subtotal", formatCurrencyAmount(totals.subtotal, sym));
  }
  if (totals.discountAmount > 0) {
    summaryLine(
      bill.discountType === "fixed" ? "Discount" : `Discount (${bill.discountValue || 0}%)`,
      `-${formatCurrencyAmount(totals.discountAmount, sym)}`
    );
  }
  if (totals.taxAmount > 0) {
    summaryLine(
      `${bill.taxLabel?.trim() || "Tax"} (${bill.taxRate || 0}%)`,
      formatCurrencyAmount(totals.taxAmount, sym)
    );
  }

  doc.setFillColor(236, 253, 245);
  doc.roundedRect(136, nextY - 2, RIGHT - 136, 10, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(6, 95, 70);
  doc.text(effectiveStatus === "paid" ? "Total Paid" : "Amount Due", 140, nextY + 4.6);
  doc.text(formatCurrencyAmount(totals.grandTotal, sym), RIGHT - 4, nextY + 4.6, {
    align: "right",
  });
  nextY += 18;

  const footerBlock = (title: string, text: string) => {
    const lines = doc.splitTextToSize(text, RIGHT - LEFT) as string[];
    const neededHeight = 8 + lines.length * LINE;
    if (nextY + neededHeight > 282) {
      doc.addPage();
      nextY = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(5, 150, 105);
    doc.text(title, LEFT, nextY);
    nextY += 4.8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(lines, LEFT, nextY);
    nextY += lines.length * LINE + 5;
  };

  if (opts.showPaymentDetails && bill.paymentInstructions?.trim()) {
    footerBlock("Payment Details", bill.paymentInstructions.trim());
  }
  if (opts.showNotes && bill.notes?.trim()) {
    footerBlock("Notes & Terms", bill.notes.trim());
  }

  doc.save(buildSmartExportFilename(bill, "pdf"));
}

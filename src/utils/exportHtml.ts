import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Bill,
  ExportThemeStyle,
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
import { sanitizeExternalUrl, sanitizeRichHtml } from "./sanitize";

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

function getThemeStyles(themeStyle: ExportThemeStyle): string {
  const commonStyles = `
    @page { margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      font-variant-numeric: tabular-nums;
      line-height: 1.5;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 28px;
      margin-bottom: 24px;
      padding-bottom: 20px;
    }
    .doc-brand {
      flex: 1 1 52%;
      min-width: 0;
    }
    .logo-header {
      margin-bottom: 12px;
    }
    .logo-header img {
      max-height: 54px;
      max-width: 190px;
      object-fit: contain;
      display: block;
    }
    .doc-eyebrow-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 4px;
    }
    .doc-eyebrow {
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
    .status-badge {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
    }
    .status-paid { background: #dcfce7; color: #15803d; }
    .status-sent { background: #e0f2fe; color: #0369a1; }
    .status-overdue { background: #ffe4e6; color: #be123c; }
    .status-void { background: #fef3c7; color: #b45309; }
    .status-draft { background: #f1f5f9; color: #475569; }

    .meta-table {
      flex: 0 0 auto;
      min-width: 240px;
      border-collapse: collapse;
    }
    .meta-table td {
      padding: 3px 0;
      font-size: 12.5px;
      vertical-align: top;
    }
    .meta-table td.meta-label {
      padding-right: 16px;
      font-weight: 600;
      white-space: nowrap;
    }
    .meta-table td.meta-value {
      text-align: right;
      white-space: nowrap;
    }
    .meta-mono {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    .parties-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      margin-bottom: 26px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .parties-grid.single-col {
      grid-template-columns: minmax(0, 1fr);
    }
    .party-block {
      font-size: 13px;
    }
    .party-label {
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 6px;
    }
    .party-name {
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 3px;
    }
    .party-line {
      margin: 2px 0;
      font-size: 12.5px;
    }

    .costs {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0 8px 0;
    }
    .costs th {
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      padding: 8px 6px;
    }
    .costs th:first-child, .costs td:first-child { padding-left: 0; }
    .costs th:last-child, .costs td:last-child { padding-right: 0; }
    .costs td {
      padding: 9px 6px;
      font-size: 13px;
      vertical-align: top;
    }
    .num {
      text-align: right !important;
      white-space: nowrap;
    }
    .task-total {
      text-align: right;
      font-weight: 700;
      margin-top: 10px;
      font-size: 14px;
    }

    .summary-wrap {
      display: flex;
      justify-content: flex-end;
      margin-top: 28px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .summary-table {
      width: 320px;
      max-width: 100%;
      border-collapse: collapse;
    }
    .summary-table td {
      padding: 6px 0;
      font-size: 13.5px;
    }
    .summary-table td.sum-val {
      text-align: right;
      font-weight: 600;
    }
    .summary-table tr.sum-grand td {
      padding-top: 12px;
      font-size: 18px;
      font-weight: 800;
    }

    .footer-section {
      margin-top: 32px;
      padding-top: 18px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .footer-section.single-col {
      grid-template-columns: minmax(0, 1fr);
    }
    .footer-title {
      font-size: 12.5px;
      font-weight: 600;
      margin-bottom: 6px;
    }
    .footer-body {
      font-size: 12.5px;
      white-space: pre-line;
      margin: 0;
    }

    @media (max-width: 640px) {
      .doc-header { flex-direction: column; }
      .meta-table { width: 100%; }
      .parties-grid, .footer-section { grid-template-columns: 1fr; }
    }
  `;

  switch (themeStyle) {
    case "minimalist":
      return (
        commonStyles +
        `
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; padding: 36px; color: #111827; max-width: 820px; margin: 0 auto; background: #fff; }
        .doc-header { border-bottom: 1px solid #e5e7eb; }
        .doc-eyebrow { color: #6b7280; }
        h1 { font-size: 22px; font-weight: 600; margin: 0; color: #111827; letter-spacing: -0.015em; }
        .meta-table td.meta-label { color: #6b7280; }
        .meta-table td.meta-value { color: #111827; }
        .party-label { color: #6b7280; }
        .party-line { color: #374151; }
        .task-card { margin-bottom: 28px; padding-bottom: 18px; border-bottom: 1px solid #f3f4f6; break-inside: avoid; page-break-inside: avoid; }
        .task-card h3 { font-size: 16px; font-weight: 600; margin: 0 0 6px 0; }
        .description { font-size: 13.5px; color: #4b5563; margin-bottom: 10px; }
        .assets, .clickup { font-size: 12px; color: #6b7280; margin-bottom: 6px; }
        .costs th { border-bottom: 1px solid #d1d5db; color: #6b7280; }
        .costs td { border-bottom: 1px solid #f3f4f6; color: #1f2937; }
        .summary-table tr.sum-grand td { border-top: 2px solid #111827; }
        .footer-section { border-top: 1px solid #e5e7eb; }
        .footer-title { color: #6b7280; }
        .footer-body { color: #374151; }
        a { color: #111827; text-decoration: underline; }
      `
      );
    case "corporate":
      return (
        commonStyles +
        `
        body { font-family: "Times New Roman", Georgia, serif; padding: 42px; color: #000; max-width: 820px; margin: 0 auto; background: #fff; }
        .doc-header { border: 2px solid #000; padding: 18px 20px; margin-bottom: 22px; }
        .doc-eyebrow { color: #000; }
        h1 { font-size: 23px; font-weight: 700; margin: 0; letter-spacing: -0.01em; }
        .status-badge { border: 1px solid #000; background: #fff !important; color: #000 !important; border-radius: 0; }
        .meta-table td.meta-label { color: #222; }
        .meta-table td.meta-value { color: #000; }
        .party-block { border: 1px solid #000; padding: 14px 16px; }
        .party-label { border-bottom: 1px solid #000; padding-bottom: 4px; margin-bottom: 8px; color: #000; }
        .task-card { margin-bottom: 24px; border: 1px solid #000; padding: 18px 20px; break-inside: avoid; page-break-inside: avoid; }
        .task-card h3 { margin: -18px -20px 14px -20px; background: #f2f2f2; padding: 10px 20px; border-bottom: 1px solid #000; font-size: 16px; }
        .description { font-size: 13.5px; color: #111; margin-bottom: 10px; }
        .assets, .clickup { font-size: 12px; color: #222; margin-bottom: 8px; }
        .costs th { border-bottom: 2px solid #000; color: #000; }
        .costs td { border-bottom: 1px solid #ccc; }
        .summary-table { border: 2px solid #000; }
        .summary-table td { padding: 7px 14px; }
        .summary-table tr.sum-grand td { border-top: 3px double #000; background: #f2f2f2; }
        .footer-section { border-top: 1px solid #000; }
        .footer-title { color: #000; }
        a { color: #000; text-decoration: underline; }
      `
      );
    case "modern":
    default:
      return (
        commonStyles +
        `
        body { font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; padding: 36px; color: #1e293b; max-width: 860px; margin: 0 auto; background: #ffffff; }
        .doc-header { border-bottom: 2px solid #f1f5f9; }
        .doc-eyebrow { color: #059669; }
        h1 { font-size: 26px; font-weight: 800; margin: 0; letter-spacing: -0.025em; color: #0f172a; }
        .meta-table { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px 14px; border-collapse: separate; border-spacing: 0 3px; }
        .meta-table td.meta-label { color: #64748b; }
        .meta-table td.meta-value { color: #0f172a; }
        .party-block { background: #f8fafc; border: 1px solid #eef2f6; border-radius: 12px; padding: 14px 16px; }
        .party-label { color: #64748b; }
        .party-name { color: #0f172a; }
        .party-line { color: #475569; }
        .task-card { background: #ffffff; padding: 22px 24px; border-radius: 14px; margin-top: 16px; border: 1px solid #e2e8f0; break-inside: avoid; page-break-inside: avoid; }
        .task-card h3 { font-size: 17px; font-weight: 700; margin: 0 0 10px 0; color: #0f172a; }
        .description { font-size: 13.5px; color: #475569; margin-bottom: 14px; line-height: 1.6; }
        .assets, .clickup { background: #f8fafc; padding: 10px 14px; border-radius: 10px; border: 1px solid #f1f5f9; margin-bottom: 10px; font-size: 12.5px; }
        .assets strong { display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .costs th { color: #64748b; border-bottom: 1px solid #e2e8f0; }
        .costs td { color: #334155; border-bottom: 1px solid #f1f5f9; }
        .task-total { color: #0f172a; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
        .summary-table { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 18px; border-collapse: separate; border-spacing: 0; }
        .summary-table td { color: #475569; }
        .summary-table td.sum-val { color: #0f172a; }
        .summary-table tr.sum-grand td { border-top: 2px solid #0f172a; color: #0f172a; }
        .footer-section { border-top: 1px solid #e2e8f0; }
        .footer-title { color: #64748b; }
        .footer-body { color: #475569; }
        a { color: #059669; text-decoration: none; }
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

  const logoHtml =
    opts.showLogo && logoDataUri
      ? `<div class="logo-header"><img src="${logoDataUri}" alt="Logo" /></div>`
      : "";

  const statusBadgeHtml =
    opts.showStatusBadge && bill.status && effectiveStatus !== "draft"
      ? `<span class="status-badge status-${effectiveStatus}">${escapeHtml(
          statusMeta.label
        )}</span>`
      : "";

  // Multi-line standard metadata rows
  const metaRows: { label: string; value: string; mono?: boolean }[] = [];
  if (opts.showInvoiceNumber && bill.invoiceNumber) {
    metaRows.push({
      label: "Invoice #",
      value: bill.invoiceNumber,
      mono: true,
    });
  }
  if (opts.showInvoiceDate && bill.date) {
    metaRows.push({
      label: "Invoice Date",
      value: formatDateLong(bill.date),
    });
  }
  if (opts.showDueDate && bill.dueDate) {
    metaRows.push({
      label: "Due Date",
      value: formatDateLong(bill.dueDate),
    });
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
    metaRows.push({
      label: "PO / Ref #",
      value: bill.poNumber.trim(),
      mono: true,
    });
  }

  const metaTableHtml =
    metaRows.length > 0
      ? `<table class="meta-table"><tbody>${metaRows
          .map(
            (r) => `
          <tr>
            <td class="meta-label">${escapeHtml(r.label)}</td>
            <td class="meta-value${r.mono ? " meta-mono" : ""}">${escapeHtml(
              r.value
            )}</td>
          </tr>`
          )
          .join("")}</tbody></table>`
      : "";

  // Parties: FROM & BILL TO
  const showFrom = opts.showSenderDetails && hasSenderProfileContent(sender);
  const showTo = opts.showClientDetails && hasClientContent(bill.client);

  const fromHtml = showFrom
    ? `<div class="party-block">
        <div class="party-label">From</div>
        ${sender.name ? `<div class="party-name">${escapeHtml(sender.name)}</div>` : ""}
        ${
          sender.contactName
            ? `<div class="party-line">${escapeHtml(sender.contactName)}</div>`
            : ""
        }
        ${
          sender.address
            ? `<div class="party-line">${formatMultilineHtml(sender.address)}</div>`
            : ""
        }
        ${
          sender.email
            ? `<div class="party-line">${escapeHtml(sender.email)}</div>`
            : ""
        }
        ${
          sender.phone
            ? `<div class="party-line">${escapeHtml(sender.phone)}</div>`
            : ""
        }
        ${
          sender.website
            ? `<div class="party-line">${escapeHtml(sender.website)}</div>`
            : ""
        }
        ${
          sender.taxId
            ? `<div class="party-line">Tax ID: ${escapeHtml(sender.taxId)}</div>`
            : ""
        }
      </div>`
    : "";

  const toHtml =
    showTo && bill.client
      ? `<div class="party-block">
          <div class="party-label">Bill To</div>
          ${
            bill.client.name
              ? `<div class="party-name">${escapeHtml(bill.client.name)}</div>`
              : ""
          }
          ${
            bill.client.contactName
              ? `<div class="party-line">Attn: ${escapeHtml(
                  bill.client.contactName
                )}</div>`
              : ""
          }
          ${
            bill.client.address
              ? `<div class="party-line">${formatMultilineHtml(
                  bill.client.address
                )}</div>`
              : ""
          }
          ${
            bill.client.email
              ? `<div class="party-line">${escapeHtml(bill.client.email)}</div>`
              : ""
          }
          ${
            bill.client.phone
              ? `<div class="party-line">${escapeHtml(bill.client.phone)}</div>`
              : ""
          }
          ${
            bill.client.taxId
              ? `<div class="party-line">Tax ID: ${escapeHtml(
                  bill.client.taxId
                )}</div>`
              : ""
          }
        </div>`
      : "";

  const partiesHtml =
    showFrom || showTo
      ? `<div class="parties-grid${
          showFrom && showTo ? "" : " single-col"
        }">${fromHtml}${toHtml}</div>`
      : "";

  const tasksHtml = (bill.tasks || [])
    .map((task) => {
      const taskTotal = computeTaskTotal(task);
      const costs = task.costs || [];

      const costsHtml = costs
        .map((cost) => {
          const lineTotal = (cost.quantity || 0) * (cost.unitCost || 0);
          const qtyDisplay = cost.unit
            ? `${cost.quantity} ${cost.unit}`
            : String(cost.quantity);
          return `
            <tr>
              <td>${escapeHtml(cost.label || "Item")}</td>
              <td class="num">${escapeHtml(
                formatCurrencyAmount(cost.unitCost || 0, currency)
              )}</td>
              <td class="num">${escapeHtml(qtyDisplay)}</td>
              <td class="num" style="font-weight: 600;">${escapeHtml(
                formatCurrencyAmount(lineTotal, currency)
              )}</td>
            </tr>
          `;
        })
        .join("");

      const assetsHtml =
        opts.showTaskAssets && (task.assets || []).length > 0
          ? `<div class="assets"><strong>Assets</strong>` +
            task.assets
              .map((a) => {
                const safeHref = sanitizeExternalUrl(a.url);
                const label = escapeHtml(a.name || a.url);
                return safeHref
                  ? `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${label}</a>`
                  : `<span>${label}</span>`;
              })
              .join("<br/>") +
            `</div>`
          : "";

      const safeClickupHref = sanitizeExternalUrl(task.clickupLink);
      const clickupHtml =
        opts.showTaskLinks && safeClickupHref
          ? `<div class="clickup"><a href="${escapeHtml(
              safeClickupHref
            )}" target="_blank" rel="noopener noreferrer">View ClickUp Task</a></div>`
          : "";

      const costBreakdownHtml =
        opts.showCostBreakdown && costs.length > 0
          ? `<table class="costs">
               <thead>
                 <tr>
                   <th style="width: 48%;">Description</th>
                   <th class="num" style="width: 18%;">Rate</th>
                   <th class="num" style="width: 14%;">Qty</th>
                   <th class="num" style="width: 20%;">Amount</th>
                 </tr>
               </thead>
               <tbody>${costsHtml}</tbody>
             </table>`
          : "";

      return `
        <div class="task-card">
          <h3>${escapeHtml(task.name || "Untitled Task")}</h3>
          ${
            task.description
              ? `<div class="description">${sanitizeRichHtml(task.description)}</div>`
              : ""
          }
          ${clickupHtml}
          ${assetsHtml}
          ${costBreakdownHtml}
          <div class="task-total">Task Total: ${escapeHtml(
            formatCurrencyAmount(taskTotal, currency)
          )}</div>
        </div>
      `;
    })
    .join("");

  // Structured Totals Summary
  const summaryRows: string[] = [];
  const hasAdjustments = totals.discountAmount > 0 || totals.taxAmount > 0;
  if (hasAdjustments) {
    summaryRows.push(`
      <tr>
        <td>Subtotal</td>
        <td class="sum-val">${escapeHtml(
          formatCurrencyAmount(totals.subtotal, currency)
        )}</td>
      </tr>
    `);
  }
  if (totals.discountAmount > 0) {
    const discLabel =
      bill.discountType === "fixed"
        ? "Discount"
        : `Discount (${bill.discountValue || 0}%)`;
    summaryRows.push(`
      <tr>
        <td>${escapeHtml(discLabel)}</td>
        <td class="sum-val">-${escapeHtml(
          formatCurrencyAmount(totals.discountAmount, currency)
        )}</td>
      </tr>
    `);
  }
  if (totals.taxAmount > 0) {
    const taxTitle = `${bill.taxLabel?.trim() || "Tax"} (${bill.taxRate || 0}%)`;
    summaryRows.push(`
      <tr>
        <td>${escapeHtml(taxTitle)}</td>
        <td class="sum-val">${escapeHtml(
          formatCurrencyAmount(totals.taxAmount, currency)
        )}</td>
      </tr>
    `);
  }

  const grandLabel = effectiveStatus === "paid" ? "Total Paid" : "Amount Due";
  summaryRows.push(`
    <tr class="sum-grand">
      <td>${escapeHtml(grandLabel)}</td>
      <td class="sum-val">${escapeHtml(
        formatCurrencyAmount(totals.grandTotal, currency)
      )}</td>
    </tr>
  `);

  // Payment Instructions & Notes Footer
  const showPayment =
    opts.showPaymentDetails && Boolean(bill.paymentInstructions?.trim());
  const showNotes = opts.showNotes && Boolean(bill.notes?.trim());

  const footerHtml =
    showPayment || showNotes
      ? `<div class="footer-section${
          showPayment && showNotes ? "" : " single-col"
        }">
          ${
            showPayment
              ? `<div>
                  <div class="footer-title">Payment Instructions</div>
                  <p class="footer-body">${escapeHtml(
                    bill.paymentInstructions!.trim()
                  )}</p>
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
    <title>${escapeHtml(bill.title)}</title>
    <style>
      ${getThemeStyles(opts.themeStyle)}
    </style>
  </head>
  <body>
    <header class="doc-header">
      <div class="doc-brand">
        ${logoHtml}
        <div class="doc-eyebrow-row">
          <span class="doc-eyebrow">Invoice</span>
          ${statusBadgeHtml}
        </div>
        <h1>${escapeHtml(bill.title)}</h1>
      </div>
      ${metaTableHtml}
    </header>
    ${partiesHtml}
    ${tasksHtml}
    <div class="summary-wrap">
      <table class="summary-table">
        <tbody>${summaryRows.join("")}</tbody>
      </table>
    </div>
    ${footerHtml}
  </body>
</html>`;
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

/**
 * Pure-JS fallback PDF exporter using jsPDF + autoTable when headless browser PDF printing isn't available.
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

  let leftY = 16;

  if (
    opts.showLogo &&
    logoDataUri &&
    (logoDataUri.startsWith("data:image/png") ||
      logoDataUri.startsWith("data:image/jpeg"))
  ) {
    try {
      const fmt = logoDataUri.startsWith("data:image/png") ? "PNG" : "JPEG";
      doc.addImage(logoDataUri, fmt, 14, 12, 26, 11, undefined, "FAST");
      leftY = 28;
    } catch {
      // ignore unsupported logo format in jsPDF fallback
    }
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(5, 150, 105);
  doc.text("Invoice", 14, leftY);
  leftY += 6;

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(bill.title || "Invoice", 105) as string[];
  doc.text(titleLines, 14, leftY);
  leftY += titleLines.length * 6;

  // Right-aligned multi-line metadata rows
  const metaRows: [string, string][] = [];
  if (opts.showInvoiceNumber && bill.invoiceNumber) {
    metaRows.push(["Invoice #:", bill.invoiceNumber]);
  }
  if (opts.showInvoiceDate && bill.date) {
    metaRows.push(["Invoice Date:", formatDateShort(bill.date)]);
  }
  if (opts.showDueDate && bill.dueDate) {
    metaRows.push(["Due Date:", formatDateShort(bill.dueDate)]);
  }
  if (opts.showServicePeriod && bill.periodStart && bill.periodEnd) {
    metaRows.push([
      "Service Period:",
      formatDateRange(bill.periodStart, bill.periodEnd, "short").replace(/–/g, "-"),
    ]);
  }
  if (opts.showBillingCycle && bill.billingCycle) {
    metaRows.push(["Billing Cycle:", getBillingCycleLabel(bill.billingCycle)]);
  }
  if (opts.showPoNumber && bill.poNumber?.trim()) {
    metaRows.push(["PO / Ref #:", bill.poNumber.trim()]);
  }

  let rightY = 16;
  doc.setFontSize(9);
  for (const [label, val] of metaRows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100, 116, 139);
    doc.text(label, 152, rightY, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(val, 196, rightY, { align: "right" });
    rightY += 5;
  }

  let nextY = Math.max(leftY, rightY) + 6;

  // FROM & BILL TO columns
  const showFrom = opts.showSenderDetails && hasSenderProfileContent(sender);
  const showTo = opts.showClientDetails && hasClientContent(bill.client);
  if (showFrom || showTo) {
    let fromEndY = nextY;
    let toEndY = nextY;

    if (showFrom) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text("From", 14, fromEndY);
      fromEndY += 4.5;
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      const fromLines = [
        sender.name,
        sender.contactName,
        sender.address,
        sender.email,
        sender.phone,
        sender.website,
        sender.taxId ? `Tax ID: ${sender.taxId}` : "",
      ].filter(Boolean) as string[];
      fromLines.forEach((line, idx) => {
        doc.setFont("helvetica", idx === 0 ? "bold" : "normal");
        const wrapped = doc.splitTextToSize(line, 86) as string[];
        doc.text(wrapped, 14, fromEndY);
        fromEndY += wrapped.length * 4.5;
      });
    }

    if (showTo && bill.client) {
      const colX = showFrom ? 110 : 14;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text("Bill To", colX, toEndY);
      toEndY += 4.5;
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      const toLines = [
        bill.client.name,
        bill.client.contactName ? `Attn: ${bill.client.contactName}` : "",
        bill.client.address,
        bill.client.email,
        bill.client.phone,
        bill.client.taxId ? `Tax ID: ${bill.client.taxId}` : "",
      ].filter(Boolean) as string[];
      toLines.forEach((line, idx) => {
        doc.setFont("helvetica", idx === 0 ? "bold" : "normal");
        const wrapped = doc.splitTextToSize(line, 86) as string[];
        doc.text(wrapped, colX, toEndY);
        toEndY += wrapped.length * 4.5;
      });
    }

    nextY = Math.max(fromEndY, toEndY) + 6;
  }

  for (const task of bill.tasks) {
    const taskTotal = computeTaskTotal(task);
    const plainDesc = stripHtmlToPlainText(task.description || "");
    const rows =
      opts.showCostBreakdown && task.costs.length > 0
        ? task.costs.map((c) => [
            c.label || "Item",
            formatCurrencyAmount(c.unitCost, sym),
            c.unit ? `${c.quantity} ${c.unit}` : String(c.quantity),
            formatCurrencyAmount(c.unitCost * c.quantity, sym),
          ])
        : [[plainDesc || "Task work", "-", "-", formatCurrencyAmount(taskTotal, sym)]];

    autoTable(doc, {
      startY: nextY,
      head: [
        [
          task.name || "Untitled Task",
          "Rate",
          "Qty",
          `Total: ${formatCurrencyAmount(taskTotal, sym)}`,
        ],
      ],
      body: rows,
      theme: "striped",
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 9,
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
        3: { halign: "right", fontStyle: "bold" },
      },
    });

    const lastY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY || nextY + 20;
    nextY = lastY + 7;
  }

  // Summary Block
  if (nextY > 250) {
    doc.addPage();
    nextY = 20;
  }

  doc.setFontSize(9.5);
  const hasAdjustments = totals.discountAmount > 0 || totals.taxAmount > 0;
  if (hasAdjustments) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text("Subtotal", 155, nextY, { align: "right" });
    doc.setTextColor(15, 23, 42);
    doc.text(formatCurrencyAmount(totals.subtotal, sym), 196, nextY, {
      align: "right",
    });
    nextY += 5.5;
  }
  if (totals.discountAmount > 0) {
    const discLabel =
      bill.discountType === "fixed"
        ? "Discount"
        : `Discount (${bill.discountValue || 0}%)`;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(discLabel, 155, nextY, { align: "right" });
    doc.setTextColor(15, 23, 42);
    doc.text(`-${formatCurrencyAmount(totals.discountAmount, sym)}`, 196, nextY, {
      align: "right",
    });
    nextY += 5.5;
  }
  if (totals.taxAmount > 0) {
    const taxTitle = `${bill.taxLabel?.trim() || "Tax"} (${bill.taxRate || 0}%)`;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(taxTitle, 155, nextY, { align: "right" });
    doc.setTextColor(15, 23, 42);
    doc.text(formatCurrencyAmount(totals.taxAmount, sym), 196, nextY, {
      align: "right",
    });
    nextY += 5.5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  const grandLabel = effectiveStatus === "paid" ? "Total Paid:" : "Amount Due:";
  doc.text(
    `${grandLabel} ${formatCurrencyAmount(totals.grandTotal, sym)}`,
    196,
    nextY + 3,
    { align: "right" }
  );
  nextY += 12;

  if (opts.showPaymentDetails && bill.paymentInstructions?.trim()) {
    const payLines = doc.splitTextToSize(
      bill.paymentInstructions.trim(),
      180
    ) as string[];
    const neededHeight = 8 + payLines.length * 4.5;
    if (nextY + neededHeight > 282) {
      doc.addPage();
      nextY = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Payment Instructions", 14, nextY);
    nextY += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(payLines, 14, nextY);
    nextY += payLines.length * 4.5 + 4;
  }

  if (opts.showNotes && bill.notes?.trim()) {
    const noteLines = doc.splitTextToSize(bill.notes.trim(), 180) as string[];
    const neededHeight = 8 + noteLines.length * 4.5;
    if (nextY + neededHeight > 282) {
      doc.addPage();
      nextY = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Notes & Terms", 14, nextY);
    nextY += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(noteLines, 14, nextY);
  }

  doc.save(buildSmartExportFilename(bill, "pdf"));
}

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Bill, ExportThemeStyle, Settings, computeBillTotal, computeTaskTotal } from "../types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getThemeStyles(themeStyle: ExportThemeStyle): string {
  const commonStyles = `
    * { box-sizing: border-box; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .costs { width: 100%; border-collapse: collapse; margin: 16px 0; }
    .costs th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e4e4e7; padding: 8px 0; }
    .costs td { padding: 10px 0; border-bottom: 1px solid #f4f4f5; font-size: 13px; }
    .task-total { text-align: right; font-weight: bold; margin-top: 12px; }
    .meta-row { font-size: 13px; color: #64748b; margin-top: -24px; margin-bottom: 28px; display: flex; gap: 16px; }
  `;

  switch (themeStyle) {
    case "minimalist":
      return (
        commonStyles +
        `
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; padding: 40px; color: #111; max-width: 800px; margin: 0 auto; }
        h1 { font-size: 24px; font-weight: 500; margin-bottom: 32px; border-bottom: 1px solid #eee; padding-bottom: 16px; }
        .task-card { margin-bottom: 40px; page-break-inside: avoid; }
        .task-card h3 { font-size: 17px; margin-bottom: 8px; }
        .description { font-size: 14px; color: #444; margin-bottom: 12px; }
        .assets, .clickup { font-size: 12px; color: #666; margin-bottom: 8px; }
        .grand-total { text-align: right; font-size: 20px; font-weight: 600; margin-top: 48px; border-top: 1px solid #000; padding-top: 16px; }
      `
      );
    case "corporate":
      return (
        commonStyles +
        `
        body { font-family: "Times New Roman", Georgia, serif; padding: 50px; color: #000; max-width: 800px; margin: 0 auto; }
        h1 { text-align: center; border: 2px solid #000; padding: 15px; margin-bottom: 40px; text-transform: uppercase; }
        .task-card { margin-bottom: 40px; border: 1px solid #000; padding: 24px; page-break-inside: avoid; }
        .task-card h3 { margin: -24px -24px 20px -24px; background: #f0f0f0; padding: 12px 24px; border-bottom: 1px solid #000; }
        .costs th { border-bottom: 2px solid #000; color: #000; }
        .costs td { border-bottom: 1px solid #ccc; }
        .grand-total { text-align: right; font-size: 24px; font-weight: bold; margin-top: 48px; border: 3px double #000; padding: 20px; }
      `
      );
    case "modern":
    default:
      return (
        commonStyles +
        `
        body { font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; padding: 40px; color: #27272a; max-width: 850px; margin: 0 auto; background: #ffffff; }
        h1 { font-size: 30px; font-weight: 800; border-bottom: 2px solid #f4f4f5; padding-bottom: 20px; margin-bottom: 36px; letter-spacing: -0.02em; color: #0f172a; }
        .task-card { background: #ffffff; padding: 28px; border-radius: 16px; margin-top: 20px; border: 1px solid #e2e8f0; page-break-inside: avoid; }
        .task-card h3 { font-size: 19px; font-weight: 700; margin: 0 0 12px 0; color: #0f172a; }
        .description { font-size: 14px; color: #475569; margin-bottom: 18px; line-height: 1.6; }
        .assets, .clickup { background: #f8fafc; padding: 14px 16px; border-radius: 10px; border: 1px solid #f1f5f9; margin-bottom: 14px; }
        .assets strong { display: block; font-size: 11px; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em; margin-bottom: 6px; }
        .costs th { color: #64748b; border-bottom: 1px solid #e2e8f0; }
        .costs td { color: #334155; border-bottom: 1px solid #f1f5f9; }
        .task-total { font-size: 15px; color: #0f172a; border-top: 1px dashed #cbd5e1; padding-top: 14px; }
        .grand-total { text-align: right; font-size: 32px; font-weight: 900; margin-top: 52px; border-top: 3px solid #0f172a; padding-top: 24px; color: #0f172a; }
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
  const currency = settings.currencySymbol || "$";
  const showBreakdown = settings.exportOptions?.showCostBreakdown !== false;
  const showLinks = settings.exportOptions?.showTaskLinks !== false;
  let totalCost = 0;

  const logoHtml = logoDataUri
    ? `<div class="logo-header"><img src="${logoDataUri}" alt="Logo" /></div>`
    : "";

  const dateDisplay = new Date(bill.date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const tasksHtml = (bill.tasks || [])
    .map((task) => {
      let taskTotal = 0;
      const costs = task.costs || [];

      const costsHtml = costs
        .map((cost) => {
          const lineTotal = (cost.quantity || 0) * (cost.unitCost || 0);
          taskTotal += lineTotal;
          return `
            <tr>
              <td>${escapeHtml(cost.label || "Item")}</td>
              <td>${escapeHtml(currency)}${cost.unitCost} &times; ${cost.quantity}</td>
              <td style="text-align: right; font-weight: 600;">${escapeHtml(currency)}${lineTotal.toFixed(2)}</td>
            </tr>
          `;
        })
        .join("");

      totalCost += taskTotal;

      const assetsHtml =
        (task.assets || []).length > 0
          ? `<div class="assets"><strong>Assets</strong>` +
            task.assets
              .map(
                (a) =>
                  `<a href="${escapeHtml(a.url)}">${escapeHtml(a.name || a.url)}</a>`
              )
              .join("<br/>") +
            `</div>`
          : "";

      const clickupHtml =
        showLinks && task.clickupLink
          ? `<div class="clickup"><a href="${escapeHtml(task.clickupLink)}">View ClickUp Task</a></div>`
          : "";

      const costBreakdownHtml =
        showBreakdown && costs.length > 0
          ? `<table class="costs">
               <thead>
                 <tr>
                   <th style="width: 50%;">Description</th>
                   <th style="width: 30%;">Rate</th>
                   <th style="text-align: right; width: 20%;">Total</th>
                 </tr>
               </thead>
               <tbody>${costsHtml}</tbody>
             </table>`
          : "";

      return `
        <div class="task-card">
          <h3>${escapeHtml(task.name || "Untitled Task")}</h3>
          <div class="description">${task.description || ""}</div>
          ${clickupHtml}
          ${assetsHtml}
          ${costBreakdownHtml}
          <div class="task-total">Task Total: ${escapeHtml(currency)}${taskTotal.toFixed(2)}</div>
        </div>
      `;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(bill.title)}</title>
    <style>
      ${getThemeStyles(settings.exportOptions?.themeStyle || "modern")}
      .logo-header { margin-bottom: 24px; }
      .logo-header img { max-height: 64px; max-width: 200px; object-fit: contain; }
    </style>
  </head>
  <body>
    ${logoHtml}
    <h1>${escapeHtml(bill.title)}</h1>
    <div class="meta-row">
      ${bill.invoiceNumber ? `<span><strong>Invoice:</strong> ${escapeHtml(bill.invoiceNumber)}</span>` : ""}
      <span><strong>Date:</strong> ${escapeHtml(dateDisplay)}</span>
    </div>
    ${tasksHtml}
    <div class="grand-total">Total Amount: ${escapeHtml(currency)}${totalCost.toFixed(2)}</div>
  </body>
</html>`;
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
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
  const sym = (settings.currencySymbol || "$").replace("₹", "Rs. ");
  const showBreakdown = settings.exportOptions?.showCostBreakdown !== false;

  let cursorY = 18;

  if (logoDataUri && (logoDataUri.startsWith("data:image/png") || logoDataUri.startsWith("data:image/jpeg"))) {
    try {
      const fmt = logoDataUri.startsWith("data:image/png") ? "PNG" : "JPEG";
      doc.addImage(logoDataUri, fmt, 14, 12, 28, 12, undefined, "FAST");
      cursorY = 30;
    } catch {
      // ignore unsupported logo format in jsPDF fallback
    }
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(bill.title || "Weekly Work Bill", 14, cursorY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  const dateLabel = new Date(bill.date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const metaText = [
    bill.invoiceNumber ? `Invoice: ${bill.invoiceNumber}` : null,
    `Date: ${dateLabel}`,
    `Tasks: ${bill.tasks.length}`,
  ]
    .filter(Boolean)
    .join("   |   ");
  doc.text(metaText, 14, cursorY + 7);

  let nextY = cursorY + 14;

  for (const task of bill.tasks) {
    const taskTotal = computeTaskTotal(task);
    const plainDesc = stripHtmlToPlainText(task.description || "");
    const rows = showBreakdown && task.costs.length > 0
      ? task.costs.map((c) => [
          c.label || "Item",
          `${sym}${c.unitCost.toFixed(2)} x ${c.quantity}`,
          `${sym}${(c.unitCost * c.quantity).toFixed(2)}`,
        ])
      : [[plainDesc || "Task work", "-", `${sym}${taskTotal.toFixed(2)}`]];

    autoTable(doc, {
      startY: nextY,
      head: [[task.name || "Untitled Task", "Rate", `Total: ${sym}${taskTotal.toFixed(2)}`]],
      body: rows,
      theme: "striped",
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 9.5,
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        2: { halign: "right", fontStyle: "bold" },
      },
    });

    const lastY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY || nextY + 20;
    nextY = lastY + 8;
  }

  const grandTotal = computeBillTotal(bill);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Total Amount: ${sym}${grandTotal.toFixed(2)}`,
    196,
    Math.min(280, nextY + 6),
    { align: "right" }
  );

  const datePart = bill.date.split("T")[0] || "export";
  doc.save(`bill-${datePart}.pdf`);
}

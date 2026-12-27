<div class="gh-nav">

[← Clients, Schedules & Numbering](./clients-and-billing-cycles.md) · [Home](./README.md) · [Next: Billing History, Search & Shortcuts →](./history-and-workflows.md)

</div>

# Live Preview, Branding & Exports

WorkBills produces clean, print-ready invoices as either **self-contained HTML** or **crisp vector PDF**, with live in-app previewing, 3 professional styles, standout attachment badges, custom logos, and 14 individual visibility switches.

---

## Business Profile & Invoice Logo

Configure your sender identity in **Settings**:

1. **Your Business Profile (From)** — Under **Settings → Business & Billing**, add your Business / Full Name, Contact Name / Role, Email, Phone, Website, Tax ID / GST / VAT / EIN, and Business Address. These appear directly under your logo in the exported invoice header.
2. **Invoice Logo** — Under **Settings → Branding & Exports**, click **Browse Logo** to select any `PNG`, `JPG`, `SVG`, `WebP`, `ICO`, or `BMP` file. WorkBills encodes your logo as an inline base64 `data:` URI so exported HTML files remain **100% self-contained** with zero broken image links when emailed.

---

## Live Invoice Preview

Click **Preview** from the **Bill Editor** to open the **Live Invoice Preview** dialog.

![Live Invoice Preview Modal with Report Field Toggles](./images/invoice-preview.png)

Inside the preview dialog you can:
- Inspect the **exact rendered HTML & PDF layout** inside a sandboxed preview frame.
- Switch instantly between **Modern**, **Minimalist**, and **Corporate** styles in the bottom toolbar.
- Click **Report Fields** to toggle any of the **14 visibility switches** live (changes are saved to your Export Preferences automatically).
- Refresh an outdated client snapshot with one click via **Use latest client details** if a warning banner appears.
- Click **Export HTML** or **Export PDF** directly from the preview footer.

---

## Three Export Styles

All three themes share a standard, balanced invoice layout: sender (`From`) under your logo on the left, prominent `Invoice` title and number on the right, `Bill To` paired with the invoice details grid, a single grouped line-items table (with task subtotals shown only for multi-line tasks), a clearly separated **Attachments** row with styled deliverable link chips, a structured `Subtotal / Discount / Tax / Amount Due` summary, and Payment Details + Footer Notes.

| Style | Visual Character |
| :--- | :--- |
| **Modern** *(Default)* | Crisp sans-serif layout with an emerald accent bar, soft table header, emerald-tinted attachment pills, hairline task group separators, and a tinted **Amount Due** panel. |
| **Minimalist** | High-contrast editorial typography with generous whitespace, outlined slate attachment tags, and subtle hairline rules. |
| **Corporate** | Structured navy-and-slate design with uppercase `INVOICE` header, navy accent rule, labeled details grid, navy left-accent attachment chips, shaded task groups, and solid navy **Amount Due** bar. |

---

## 14 Granular Report Field Toggles

Toggle any field on or off in **Settings → Branding & Exports** or live inside **Preview → Report Fields**:

| Group | Available Switches |
| :--- | :--- |
| **Header & Parties** | `Logo`, `From (Sender)`, `Bill To (Client)`, `Status Badge` |
| **Invoice Metadata** | `Invoice #`, `Invoice Date`, `Due Date`, `Service Period`, `Billing Cycle`, `PO / Ref #` |
| **Tasks & Deliverables** | `Cost Breakdown`, `Asset Links` |
| **Footer** | `Payment Details`, `Notes & Terms` |

---

## Smart Export Filenames & PDF Engine

### Smart Export Filenames
WorkBills automatically proposes clean, collision-resistant filenames based on your invoice number and client name:
- With Invoice # and Client: `INV-2026-0048_Acme-Labs-Inc.pdf`
- With Invoice # only: `INV-2026-0048.pdf`
- Without Invoice #: `Invoice-2026-12-16_Acme-Labs-Inc.pdf`

### Clickable Export Location in the Confirmation Banner
Immediately after saving an HTML or PDF invoice (from the Bill Editor, Live Preview, Billing History, or right-click menu), the confirmation banner at the bottom-right displays a **clickable file location chip** showing the saved folder and filename. Hovering pauses auto-dismiss, and clicking the chip opens **Windows File Explorer** with your exported file highlighted.

### Vector PDF Rendering Pipeline
1. **Primary Engine (Desktop & Local Backend)** — WorkBills prints your styled HTML through headless **Microsoft Edge** or **Google Chrome** (`--print-to-pdf --no-pdf-header-footer`, running silently with `CREATE_NO_WINDOW`) for crisp selectable vector text, A4 `@page` margins, and repeating table headers across multi-page invoices.
2. **Automatic Fallback** — If neither Edge nor Chrome is available (or when running in Browser Local Storage mode), WorkBills automatically generates a matching PDF via built-in `jsPDF` + `jspdf-autotable` with automatic page breaks before Payment Instructions and Notes.

<div class="gh-nav">

---

[← Clients, Schedules & Numbering](./clients-and-billing-cycles.md) · [Home](./README.md) · [Next: Billing History, Search & Shortcuts →](./history-and-workflows.md)

</div>

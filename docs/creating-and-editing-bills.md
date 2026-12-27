<div class="gh-nav">

[← Dashboard & Revenue Analytics](./dashboard-and-analytics.md) · [Home](./README.md) · [Next: Clients, Schedules & Numbering →](./clients-and-billing-cycles.md)

</div>

# Creating & Editing Bills

WorkBills is designed so creating a structured, itemized invoice takes seconds while keeping full control over every date, task description, rate formula, discount, and tax rule.

---

## Creating a New Bill

Click **+ New Bill** in the top bar or sidebar (or open the Command Palette with `Ctrl+K` → **Create New Bill**) to launch the **New Invoice / Work Bill** dialog.

![New Invoice / Work Bill Modal](./images/new-bill-modal.png)

Every field is automatically pre-filled from your **Billing Schedule**, **Default Client**, and **Invoice Defaults** in Settings:

- **Client (Bill To)** — Select an existing saved client, edit the selected client inline, or click **+ New Client** without losing your chosen dates or PO #. Picking a client with custom billing defaults automatically applies their preferred billing cycle, currency, and payment terms.
- **Billing Cycle** — Switch between `Weekly`, `Monthly`, `Daily`, and `Custom`.
- **Invoice Date & Due Date** — Pick an Invoice Date and choose payment terms (`Due on Receipt`, `Net 7`, `Net 14`, `Net 15`, `Net 30`, `Net 45`, `Net 60`, or `Custom Date`). Changing the Invoice Date automatically recalculates the Due Date and Service Period (unless you manually customized the range).
- **Service Period** — Automatically populated from your schedule rules (`Start Date` to `End Date`, with a one-click **Reset to range** action if you customize it). Daily bills automatically lock to a single day.
- **PO / Reference #** — Optional client purchase order or sprint reference.
- **Live Invoice Summary** — Shows the exact next **Invoice #**, auto-linked title, day count, and dates before you click **Create Invoice**.

---

## Inside the Bill Editor

Once created (or opened from the Dashboard, Sidebar, or Billing History), the **Bill Editor** brings invoice metadata, deliverables, totals, and export actions into one focused workspace.

![Bill and Deliverables Editor](./images/bill-editor.png)

### Invoice Header & Metadata

- **Auto-Linked Title** — Automatically stays in sync with your Invoice # and Client (e.g., `Invoice INV-2026-0048 - Acme Labs Inc.`). You can click the title to edit it manually; if customized, a **Sync Title** button lets you revert to the auto-linked pattern at any time.
- **Inline Invoice # & Duplicate Guard** — Edit the invoice number directly; if another bill in your history uses the same number, WorkBills displays an immediate duplicate warning.
- **Status Tracking** — Set status to **Draft**, **Sent**, **Paid**, or **Void**. Marking a bill **Paid** records `paidAt` automatically. Any **Sent** bill whose Due Date has passed is automatically surfaced as **Overdue** across the Dashboard, Sidebar, and History.
- **Outdated Client Snapshot Detection** — Every invoice stores a frozen `Bill To` snapshot so historical invoices never silently change when you edit a client later. If you add an address, phone, or email to that client in Settings, the editor detects the difference and shows a **Client details changed · Update** button to refresh the snapshot on demand.
- **Custom Service Period Protection** — Changing the Invoice Date only recalculates the Service Period if it still matches the automatic range, preserving manually edited service windows.

---

## Adding & Editing Tasks (Deliverables)

Click **+ Add Task** (or press `Ctrl+N` inside the editor) to open the **Task Editor** dialog.

![Task Editor Modal with Inline Math](./images/task-editor.png)

### Rich-Text & Markdown Notes, Smart Links & Templates
- **Rich Text, Markdown & Preview Modes** — Switch seamlessly between **Rich Text**, raw **Markdown** source, and rendered **Preview** right above the editor (all three panes can be dragged vertically to resize), click the **Table** icon in the Rich Text toolbar or **Insert Table** in Markdown to open the visual Table Builder, or click **`?`** for the quick syntax guide.
- **Live Markdown Shortcuts & Tables** — Type `# ` / `## ` / `### ` for headings, `**bold**`, `*italic*`, `~~strikethrough~~`, `` `inline code` ``, `- ` / `1. ` for lists, `[ ] ` / `[x] ` for interactive checklists, `> ` for blockquotes, `` ``` `` for code blocks, `[label](https://url)` for links, and GitHub-Flavored Markdown **pipe tables** (`| Col | Col |` with `:---` / `:---:` / `---:` alignment). Pasting Markdown or tables converts cleanly and preserves table formatting automatically across the Bill Editor and all HTML/PDF export themes.
- **Paste URL to Hyperlink** — Select any text inside Description & Notes and paste a URL (`https://`, `http://`, `mailto:`, or `www.`) to immediately turn that selection into a clickable link.
- **Right-Click Link Editing & Formatting** — Right-click any link or text selection inside Description & Notes to **Edit Link** (`Ctrl+K`), **Open Link**, **Copy Link Address**, **Remove Link**, or apply inline formatting (`Bold`, `Italic`, `Underline`, `Strikethrough`, `Inline Code`).
- **Strict Sanitization & Full-Task Templates** — All rich-text HTML is sanitized against a strict allowlist (`src/utils/sanitize.ts`) both in-app and in exported invoices. Click **Save as Template** (or **Update Template** when editing an existing template name) to save the **entire deliverable** — name, rich/Markdown notes (including tables), full Cost Breakdown (line items, rates, qty, units), and Deliverable Assets — and load any saved template later from **Quick load template** (which displays each template's line-item count and total).

### Managing Task Templates (Library)
Open **Task Templates** under **Library** in the left sidebar (or press `Ctrl+K` → **Go to Task Templates**) to browse, search (`Ctrl+F`), create, edit, duplicate, and delete reusable deliverable blueprints outside the Bill Editor. Each card shows a preview of the notes, line-item rates, asset count, and total amount.

![WorkBills Task Templates Library View](./images/task-templates.png)

### Deliverable Asset Links
- Attach unlimited **Deliverable Assets** (Figma files, GitHub PRs, design specs, Loom videos, live previews) with custom labels and URLs. External URLs enforce safe `http:`, `https:`, and `mailto:` protocols and render as prominent **Attachments** chips on exported invoices.

### Cost Breakdown & Safe Inline Math
Add as many line items as needed per task with **Line item**, **Rate (math)**, **Qty**, and **Unit** (`hrs`, `days`, `qty`, `items`, `fixed`, `pages`, or blank):

- Both **Rate** and **Qty** support live inline arithmetic using `+`, `-`, `*`, `/`, and parentheses — for example, typing `95 * 1.25` or `(45 + 15) * 2` displays a live `fx` **FormulaBadge** preview (`fx 95 * 1.25 = $118.75`) and resolves to a clean 2-decimal number on blur.
- Expressions are evaluated by a safe recursive-descent parser (no `eval()`).

### Organizing Tasks in the Editor
- **Drag to Reorder** — Grab the drag handle on any task card to reorder deliverables smoothly.
- **Search Tasks (`Ctrl+F`)** — Filter tasks within a long bill by name, notes, or line items.
- **Collapse / Expand All** — Toggle compact card summaries when reviewing large multi-task bills.
- **Duplicate or Delete Task** — Clone a recurring task with one click or delete with confirmation.

---

## Discounts, Tax, Payment Instructions & Saving

At the bottom of the Bill Editor:

- **Discount** — Toggle between percentage (`%`) and fixed currency discounts.
- **Tax** — Customize the tax label (e.g., `Tax`, `GST`, `VAT`) and percentage rate; tax is calculated on the post-discount taxable subtotal (`Subtotal − Discount + Tax = Amount Due`).
- **Payment Instructions & Notes** — Expand to override your default payment details (bank/ACH/SWIFT/UPI/Wise) or footer notes for that specific invoice.
- **Saving & Unsaved Changes Guard** — Press `Ctrl+S` or click **Save** to commit changes to `workbills.db`. Navigating away or closing the app while a bill has unsaved changes triggers a confirmation guard so you never lose work accidentally.

<div class="gh-nav">

---

[← Dashboard & Revenue Analytics](./dashboard-and-analytics.md) · [Home](./README.md) · [Next: Clients, Schedules & Numbering →](./clients-and-billing-cycles.md)

</div>

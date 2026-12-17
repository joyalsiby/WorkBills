<div class="gh-nav">

[← Getting Started](./getting-started.md) · [Home](./README.md) · [Next: Creating & Editing Bills →](./creating-and-editing-bills.md)

</div>

# Dashboard & Revenue Analytics

The **Dashboard** gives you an instant, offline financial overview of your recent revenue, payment status, billing velocity, and top deliverables — all computed live from `workbills.db`.

![WorkBills Dashboard — Orven Obsidian Dark](./images/dashboard-dark.png)

---

## Time Window Selector (`7D / 30D / 90D / All`)

In the top header bar (when on the Dashboard), use the segmented time-range control to filter analytics across:

- **`7D`** — Bills dated within the last 7 days
- **`30D`** — Bills dated within the last 30 days *(default)*
- **`90D`** — Bills dated within the last 90 days
- **`All`** — Your entire billing history

Switching the time window updates the period Revenue KPI, Average Per Bill, Work Volume, Earnings Trajectory chart, and Deliverables Mix donut chart simultaneously.

---

## 4-Card KPI Strip

| KPI Card | What It Measures |
| :--- | :--- |
| **Monthly Revenue** | Rolling total billed across the past **28 days (4 weeks)**, paired with a 20-segment meter showing its share of all-time earnings and bill count. |
| **Revenue (`Window`)** | Total billed inside the active time window. When bills use statuses (`Sent`, `Paid`, `Overdue`), displays **paid total**, **pending amount**, and **overdue count**. Hovering over the figure shows the exact unrounded total. |
| **Average Per Bill** | Mean invoice total across the active window along with average deliverables density (`tasks/bill`). |
| **Work Volume** | Total bills and billed deliverable tasks in the active window. Click the card to jump directly to **Billing History**. |

### Mixed-Currency Awareness

If your filtered bills span multiple currencies (for example, a USD client and an EUR or INR client), WorkBills automatically detects mixed currencies and displays a clear per-currency breakdown badge (such as `$4,200.00 + €1,850.00`) instead of summing incompatible currencies blindly.

---

## Earnings Trajectory Chart

The **Earnings Trajectory** bar chart displays every bill in the active window in chronological order:

- **Horizontally Scrollable with Sticky Y-Axis** — Even with dozens of historical bills, you can scroll horizontally (including mouse-wheel scrolling) while the currency Y-axis stays pinned on the left.
- **Peak Bill Highlight** — The highest-earning bill in the window is highlighted with an emerald gradient bar and summary pill.
- **Interactive Navigation** — Hover any bar to inspect its title, task count, and total; **click any bar** to open that bill directly in the Bill Editor.

---

## Deliverables Mix Donut Ring

The **Deliverables Mix** chart shows revenue share by your top 6 recurring task names (with remaining tasks rolled into **Other Deliverables**):

- **Case-Insensitive Grouping** — Tasks named `"Design System Tokens"` and `"design system tokens"` are automatically combined into one segment so minor capitalization differences never split your analytics.
- **Count & Share** — Each legend row shows the occurrence count (e.g. `3x`), total billed amount, and percentage share.

---

## Recent Bills Quick Access

Below the analytics row, **Recent Bills** lists your 6 most recent invoices with status pills (`Draft`, `Sent`, `Paid`, `Overdue`, `Void`), client badge, billing cycle, invoice number, service period, and grand total. Click any row to jump back into editing, or click **View All** to open [Billing History](./history-and-workflows.md).

---

## Dark & Light Themes

WorkBills ships with **Orven Obsidian (Dark)**, **Alabaster (Light)**, and **System Default** themes. Toggle dark/light anytime from the sun/moon icon in the top bar, via the Command Palette (`Ctrl+K`), or in **Settings**.

![WorkBills Dashboard — Alabaster Light](./images/dashboard-light.png)

<div class="gh-nav">

---

[← Getting Started](./getting-started.md) · [Home](./README.md) · [Next: Creating & Editing Bills →](./creating-and-editing-bills.md)

</div>

<div class="gh-nav">

[← Creating & Editing Bills](./creating-and-editing-bills.md) · [Home](./README.md) · [Next: Live Preview, Branding & Exports →](./exporting-and-branding.md)

</div>

# Clients, Schedules & Numbering

WorkBills adapts to freelancers, agencies, and contractors billing on any cadence — weekly, monthly, daily, or custom project milestones — across multiple clients and currencies.

---

## Managing Clients

Open **Clients** under **Library** in the left sidebar (or press `Ctrl+K` → **Go to Clients**), or add/edit clients inline from **New Bill** or the **Bill Editor**, to manage your Clients Directory. Search clients with `Ctrl+F`, see each client's invoice count and total billed volume at a glance, and pin a **Default Client** with the star icon.

![WorkBills Clients Directory View](./images/clients-directory.png)

### Client Profile Fields

| Field | Purpose |
| :--- | :--- |
| **Client / Company Name** *(required)* | Displayed in `Bill To`, Dashboard badges, History filters, and linked invoice titles. |
| **Short Code** | Up to 8 uppercase alphanumeric characters (e.g., `ACME`, `MRDN`). Auto-derived from the client name if left blank, and usable via the `{CLIENT}` invoice number token. |
| **Contact Person (Attn)** | Displayed as `Attn:` in `Bill To` (automatically hidden if identical to the client name). |
| **Email, Phone, Tax ID / GST / VAT & Billing Address** | Rendered cleanly in the `Bill To` block on HTML and PDF invoices. |
| **Client Billing Preferences** *(optional)* | Override global defaults per client for **Currency**, **Billing Cycle**, **Payment Terms**, and **Default Client Notes**. |
| **Default Client** | Click the star icon (or toggle **Set as Default**) to pre-select your primary client on every new invoice. |

### Frozen `Bill To` Snapshots

Every invoice stores a **frozen snapshot** of the client's details at creation time so historical invoices remain audit-accurate even if a client changes offices or billing contacts later.

- **Edit for this bill only vs. update Clients Directory** — When editing a client from the Bill Editor, toggle **Also update saved client in Clients Directory** on or off depending on whether you want a one-off change or a global update.
- **Syncing outdated snapshots** — If you update a client's details in Clients after creating a draft invoice, both the **Bill Editor** and **Live Invoice Preview** detect the mismatch and display a one-click **Use latest client details** / **Client details changed · Update** button.

---

## Billing Schedules & Period Modes

Configure your default cadence in **Settings → Business & Billing → Billing Schedule & Cadence**. WorkBills supports four cycles:

![Settings — Business and Billing Hub](./images/settings-workspace.png)

| Cycle | How Dates Are Calculated |
| :--- | :--- |
| **Weekly** | Picks the next (or same-day) occurrence of your preferred **Weekly Billing Day** (Sunday–Saturday) and computes the 7-day service period automatically. |
| **Monthly** | Picks your preferred **Monthly Billing Date** (`1st` through `31st`). Days `29`, `30`, and `31` automatically **clamp to the last day of shorter months** (e.g., Feb 28/29, Apr 30) without losing your anchor for subsequent months. |
| **Daily** | Single-day invoice where Invoice Date, Period Start, and Period End are the same date. |
| **Custom** | Starts with a 7-day seed window ending on today's date, with fully independent Invoice Date, Start Date, and End Date. |

### Rolling (Same-Day) vs. Next-Day Billing

For **Weekly** and **Monthly** schedules, choose between two **Period Cycle** modes:

![Rolling Same-Day vs Next-Day Billing](./images/diagram-billing-cycles.svg)

- **Rolling (Same-Day)** — The service period ends **on** the billing date.
  - *Weekly example (Sunday)*: Mon–Sun, billed Sunday.
  - *Monthly example (31st)*: Mar 1 – Mar 31, billed Mar 31 (and Feb 1 – Feb 28, billed Feb 28).
- **Next-Day Billing** — The service period ends **the day before** the billing date.
  - *Weekly example (Sunday)*: Sun–Sat, billed Sunday.
  - *Monthly example (1st)*: Dec 1 – Dec 31, billed Jan 1.

Settings shows a live **Next billing date** and **Covered period** preview (including a February clamping example when billing on the 29th–31st) so you can verify your schedule before creating a bill.

---

## Token-Based Invoice Numbering

Configure automatic invoice numbers in **Settings → Business & Billing → Invoice Numbering & Linked Titles**.

### Supported Number Tokens

| Token | Output Example | Description |
| :--- | :--- | :--- |
| `{PREFIX}` | `INV` | Your custom prefix (e.g., `INV`, `WB`, `NS`). |
| `{YYYY}` | `2026` | 4-digit invoice year. |
| `{YY}` | `26` | 2-digit invoice year. |
| `{MM}` | `12` | 2-digit invoice month (`01`–`12`). |
| `{DD}` | `18` | 2-digit invoice day (`01`–`31`). |
| `{CLIENT}` | `ACME` | Client Short Code (empty delimiters automatically collapse cleanly, e.g. `INV-2026-0001`). |
| `{SEQ:N}` | `0041` | Zero-padded sequence number to `N` digits (`1`–`8`; `{SEQ}` defaults to 4 digits). |

### Built-in Presets & Reset Policies

Built-in presets include `{PREFIX}-{YYYY}-{SEQ:4}`, `{PREFIX}-{YY}{MM}-{SEQ:3}`, `{PREFIX}-{CLIENT}-{YYYY}-{SEQ:3}`, and `{PREFIX}-{SEQ:5}` — or enter any custom template.

Choose how the sequence counter resets:
- **Yearly** — Resets every January 1 (`scopeKey: "2026"`).
- **Monthly** — Resets every month (`scopeKey: "2026-12"`).
- **Never** — Continuous global sequence (`scopeKey: "global"`).

> **High-Water Counter Protection:** WorkBills tracks both your existing history and a high-water sequence counter inside `workbills.db`. Deleting an invoice never accidentally reuses its number. You can also manually bump the **Next Sequence** number in Settings whenever you migrate from another tool.

---

## Linked Invoice Titles

Keep invoice titles consistent automatically using **Linked Invoice Title Format** tokens:

| Token | Output Example |
| :--- | :--- |
| `{INV}` | `INV-2026-0048` |
| `{CLIENT}` | `Acme Labs Inc.` |
| `{DATE}` | `December 16, 2026` |
| `{CYCLE}` | `Weekly` |
| `{PERIOD}` | `Dec 9 - Dec 15, 2026` |

Default pattern: `Invoice {INV} - {CLIENT}`. Orphaned separators are trimmed automatically when a bill has no client assigned.

<div class="gh-nav">

---

[← Creating & Editing Bills](./creating-and-editing-bills.md) · [Home](./README.md) · [Next: Live Preview, Branding & Exports →](./exporting-and-branding.md)

</div>

import {
  Bill,
  BillingCycle,
  Client,
  ClientSnapshot,
  EffectiveInvoiceStatus,
  ExportOptions,
  InvoiceDefaults,
  InvoiceNumberingConfig,
  InvoiceStatus,
  SenderProfile,
  SequenceResetPolicy,
  Settings,
} from "../types";
import {
  addDaysYmd,
  extractYmd,
  formatDateLong,
  formatDateRange,
  getBillingCycleLabel,
  parseYmd,
  todayYmd,
} from "./billingDates";

export const DEFAULT_INVOICE_NUMBERING: InvoiceNumberingConfig = {
  prefix: "INV",
  pattern: "{PREFIX}-{YYYY}-{SEQ:4}",
  resetPolicy: "yearly",
  titlePattern: "Invoice {INV} - {CLIENT}",
  sequenceCounters: {},
};

export const DEFAULT_INVOICE_DEFAULTS: InvoiceDefaults = {
  paymentTermsDays: 14,
  taxLabel: "Tax",
  taxRate: 0,
  paymentInstructions: "",
  footerNotes: "Thank you for your business!",
};

export const DEFAULT_SENDER_PROFILE: SenderProfile = {
  name: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
  website: "",
  taxId: "",
};

export const DEFAULT_EXPORT_OPTIONS: Required<ExportOptions> = {
  showTaskLinks: true,
  showCostBreakdown: true,
  themeStyle: "modern",
  showLogo: true,
  showSenderDetails: true,
  showClientDetails: true,
  showInvoiceNumber: true,
  showInvoiceDate: true,
  showDueDate: true,
  showServicePeriod: true,
  showBillingCycle: true,
  showPoNumber: true,
  showStatusBadge: true,
  showPaymentDetails: true,
  showNotes: true,
  showTaskAssets: true,
};

export const INVOICE_NUMBER_PATTERN_PRESETS: {
  value: string;
  label: string;
  sublabel: string;
}[] = [
  {
    value: "{PREFIX}-{YYYY}-{SEQ:4}",
    label: "{PREFIX}-{YYYY}-{SEQ:4}",
    sublabel: "INV-2026-0041 (Standard)",
  },
  {
    value: "{PREFIX}-{YY}{MM}-{SEQ:3}",
    label: "{PREFIX}-{YY}{MM}-{SEQ:3}",
    sublabel: "INV-2612-001 (Year+Month)",
  },
  {
    value: "{PREFIX}-{CLIENT}-{YYYY}-{SEQ:3}",
    label: "{PREFIX}-{CLIENT}-{YYYY}-{SEQ:3}",
    sublabel: "INV-ACME-2026-001 (Client Code)",
  },
  {
    value: "{PREFIX}-{SEQ:5}",
    label: "{PREFIX}-{SEQ:5}",
    sublabel: "INV-00041 (Continuous)",
  },
];

export const INVOICE_TITLE_PATTERN_PRESETS: {
  value: string;
  label: string;
  sublabel: string;
}[] = [
  {
    value: "Invoice {INV} - {CLIENT}",
    label: "Invoice {INV} - {CLIENT}",
    sublabel: "Invoice INV-2026-0041 - Acme Corp",
  },
  {
    value: "Invoice {INV}",
    label: "Invoice {INV}",
    sublabel: "Invoice INV-2026-0041",
  },
  {
    value: "{INV} - {CLIENT}",
    label: "{INV} - {CLIENT}",
    sublabel: "INV-2026-0041 - Acme Corp",
  },
  {
    value: "{CYCLE} Invoice - {INV}",
    label: "{CYCLE} Invoice - {INV}",
    sublabel: "Weekly Invoice - INV-2026-0041",
  },
  {
    value: "Work Bill - {INV}",
    label: "Work Bill - {INV}",
    sublabel: "Work Bill - INV-2026-0041",
  },
];

export const SEQUENCE_RESET_OPTIONS: {
  value: SequenceResetPolicy;
  label: string;
  sublabel: string;
}[] = [
  { value: "yearly", label: "Yearly", sublabel: "Resets every Jan 1" },
  { value: "monthly", label: "Monthly", sublabel: "Resets every month" },
  { value: "never", label: "Never", sublabel: "Continuous sequence" },
];

export const PAYMENT_TERMS_OPTIONS: {
  value: string;
  label: string;
  days: number;
}[] = [
  { value: "0", label: "Due on Receipt", days: 0 },
  { value: "7", label: "Net 7 (7 days)", days: 7 },
  { value: "14", label: "Net 14 (14 days)", days: 14 },
  { value: "15", label: "Net 15 (15 days)", days: 15 },
  { value: "30", label: "Net 30 (30 days)", days: 30 },
  { value: "45", label: "Net 45 (45 days)", days: 45 },
  { value: "60", label: "Net 60 (60 days)", days: 60 },
];

export const INVOICE_STATUS_OPTIONS: {
  value: InvoiceStatus;
  label: string;
}[] = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
];

export const COST_UNIT_PRESETS: { value: string; label: string }[] = [
  { value: "", label: "No unit" },
  { value: "hrs", label: "hrs" },
  { value: "days", label: "days" },
  { value: "qty", label: "qty" },
  { value: "items", label: "items" },
  { value: "fixed", label: "fixed" },
  { value: "pages", label: "pages" },
];

export function normalizeExportOptions(
  partial?: Partial<ExportOptions> | null
): Required<ExportOptions> {
  return {
    ...DEFAULT_EXPORT_OPTIONS,
    ...(partial || {}),
    showTaskLinks: partial?.showTaskLinks !== false,
    showCostBreakdown: partial?.showCostBreakdown !== false,
    themeStyle: partial?.themeStyle || "modern",
    showLogo: partial?.showLogo !== false,
    showSenderDetails: partial?.showSenderDetails !== false,
    showClientDetails: partial?.showClientDetails !== false,
    showInvoiceNumber: partial?.showInvoiceNumber !== false,
    showInvoiceDate: partial?.showInvoiceDate !== false,
    showDueDate: partial?.showDueDate !== false,
    showServicePeriod: partial?.showServicePeriod !== false,
    showBillingCycle: partial?.showBillingCycle !== false,
    showPoNumber: partial?.showPoNumber !== false,
    showStatusBadge: partial?.showStatusBadge !== false,
    showPaymentDetails: partial?.showPaymentDetails !== false,
    showNotes: partial?.showNotes !== false,
    showTaskAssets: partial?.showTaskAssets !== false,
  };
}

export function normalizeInvoiceNumbering(
  partial?: Partial<InvoiceNumberingConfig> | null
): InvoiceNumberingConfig {
  const reset = partial?.resetPolicy;
  const resetPolicy: SequenceResetPolicy =
    reset === "yearly" || reset === "monthly" || reset === "never"
      ? reset
      : DEFAULT_INVOICE_NUMBERING.resetPolicy;

  return {
    prefix: (partial?.prefix || DEFAULT_INVOICE_NUMBERING.prefix).trim() || "INV",
    pattern:
      (partial?.pattern || DEFAULT_INVOICE_NUMBERING.pattern).trim() ||
      DEFAULT_INVOICE_NUMBERING.pattern,
    resetPolicy,
    titlePattern:
      (partial?.titlePattern || DEFAULT_INVOICE_NUMBERING.titlePattern).trim() ||
      DEFAULT_INVOICE_NUMBERING.titlePattern,
    sequenceCounters: { ...(partial?.sequenceCounters || {}) },
  };
}

export function normalizeInvoiceDefaults(
  partial?: Partial<InvoiceDefaults> | null
): InvoiceDefaults {
  const rawTerms = Number(partial?.paymentTermsDays);
  const paymentTermsDays =
    Number.isFinite(rawTerms) && rawTerms >= 0
      ? Math.round(rawTerms)
      : DEFAULT_INVOICE_DEFAULTS.paymentTermsDays;
  const rawTax = Number(partial?.taxRate);
  const taxRate = Number.isFinite(rawTax) && rawTax >= 0 ? rawTax : 0;

  return {
    paymentTermsDays,
    taxLabel: (partial?.taxLabel ?? DEFAULT_INVOICE_DEFAULTS.taxLabel).trim() || "Tax",
    taxRate,
    paymentInstructions: partial?.paymentInstructions ?? "",
    footerNotes:
      partial?.footerNotes !== undefined
        ? partial.footerNotes
        : DEFAULT_INVOICE_DEFAULTS.footerNotes,
  };
}

export function normalizeSenderProfile(
  partial?: Partial<SenderProfile> | null
): SenderProfile {
  return {
    name: partial?.name || "",
    contactName: partial?.contactName || "",
    email: partial?.email || "",
    phone: partial?.phone || "",
    address: partial?.address || "",
    website: partial?.website || "",
    taxId: partial?.taxId || "",
  };
}

export function hasSenderProfileContent(profile?: SenderProfile | null): boolean {
  if (!profile) return false;
  return Boolean(
    profile.name?.trim() ||
      profile.contactName?.trim() ||
      profile.email?.trim() ||
      profile.phone?.trim() ||
      profile.address?.trim() ||
      profile.website?.trim() ||
      profile.taxId?.trim()
  );
}

export function hasClientContent(client?: ClientSnapshot | Client | null): boolean {
  if (!client) return false;
  return Boolean(
    client.name?.trim() ||
      client.contactName?.trim() ||
      client.email?.trim() ||
      client.phone?.trim() ||
      client.address?.trim() ||
      client.taxId?.trim()
  );
}

export function toClientSnapshot(client: Client): ClientSnapshot {
  return {
    name: client.name.trim(),
    ...(client.code?.trim() ? { code: client.code.trim().toUpperCase() } : {}),
    ...(client.contactName?.trim() ? { contactName: client.contactName.trim() } : {}),
    ...(client.email?.trim() ? { email: client.email.trim() } : {}),
    ...(client.phone?.trim() ? { phone: client.phone.trim() } : {}),
    ...(client.address?.trim() ? { address: client.address.trim() } : {}),
    ...(client.taxId?.trim() ? { taxId: client.taxId.trim() } : {}),
  };
}

/**
 * True when a bill's frozen client snapshot no longer matches the saved client
 * in Settings (e.g. address, email or phone were added after the bill was created).
 */
export function isClientSnapshotOutdated(
  client: Client | null | undefined,
  snapshot: ClientSnapshot | null | undefined
): boolean {
  if (!client) return false;
  const latest = toClientSnapshot(client);
  const current: ClientSnapshot = snapshot || { name: "" };
  const keys: (keyof ClientSnapshot)[] = [
    "name",
    "code",
    "contactName",
    "email",
    "phone",
    "address",
    "taxId",
  ];
  return keys.some(
    (k) => (latest[k] || "").trim() !== (current[k] || "").trim()
  );
}

export function deriveClientCode(name: string, explicitCode?: string): string {
  const cleanExplicit = (explicitCode || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
  if (cleanExplicit) return cleanExplicit;
  const words = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 4);
  return words
    .map((w) => w[0])
    .join("")
    .slice(0, 4);
}

export function getSequenceScopeKey(
  billingDateYmd: string,
  resetPolicy: SequenceResetPolicy
): string {
  if (resetPolicy === "never") return "global";
  const { year, month } = parseYmd(billingDateYmd);
  if (resetPolicy === "monthly") {
    return `${year}-${String(month + 1).padStart(2, "0")}`;
  }
  return String(year);
}

/**
 * Extracts the trailing numeric sequence from an invoice number (e.g., "INV-2026-0041" -> 41).
 */
export function extractTrailingSequence(invoiceNumber?: string | null): number | null {
  if (!invoiceNumber) return null;
  const match = invoiceNumber.trim().match(/(\d+)\s*$/);
  if (!match) return null;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Computes the next available sequence number for a given date & reset policy,
 * respecting BOTH existing history bills and the high-water mark stored in settings
 * so deleting or archiving a bill never accidentally reuses an invoice number.
 */
export function computeNextSequenceNumber(
  billingDateYmd: string,
  history: Bill[],
  config: InvoiceNumberingConfig
): { scopeKey: string; nextSeq: number } {
  const scopeKey = getSequenceScopeKey(billingDateYmd, config.resetPolicy);
  let maxUsed = Number(config.sequenceCounters?.[scopeKey]) || 0;

  for (const bill of history) {
    if (!bill.invoiceNumber) continue;
    const billScope = getSequenceScopeKey(extractYmd(bill.date), config.resetPolicy);
    if (billScope !== scopeKey) continue;
    const seq = extractTrailingSequence(bill.invoiceNumber);
    if (seq !== null && seq > maxUsed) {
      maxUsed = seq;
    }
  }

  return { scopeKey, nextSeq: maxUsed + 1 };
}

/**
 * Renders a token-based invoice number pattern.
 * Supported tokens: {PREFIX}, {YYYY}, {YY}, {MM}, {DD}, {CLIENT}, {SEQ}, {SEQ:N}
 */
export function formatInvoiceNumberFromPattern(params: {
  pattern: string;
  prefix: string;
  billingDateYmd: string;
  sequence: number;
  clientCode?: string;
}): string {
  const { year, month, day } = parseYmd(params.billingDateYmd);
  const yyyy = String(year);
  const yy = yyyy.slice(-2);
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  const prefix = (params.prefix || "INV").trim() || "INV";
  const client = (params.clientCode || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);

  let rendered = (params.pattern || DEFAULT_INVOICE_NUMBERING.pattern)
    .replace(/\{PREFIX\}/gi, prefix)
    .replace(/\{YYYY\}/gi, yyyy)
    .replace(/\{YY\}/gi, yy)
    .replace(/\{MM\}/gi, mm)
    .replace(/\{DD\}/gi, dd)
    .replace(/\{CLIENT\}/gi, client)
    .replace(/\{SEQ(?::(\d+))?\}/gi, (_, padRaw) => {
      const pad = Math.min(8, Math.max(1, Number(padRaw) || 4));
      return String(Math.max(1, Math.round(params.sequence))).padStart(pad, "0");
    });

  // Clean up collapsed delimiters if {CLIENT} was empty (e.g. "INV--2026-0001" -> "INV-2026-0001")
  rendered = rendered
    .replace(/--+/g, "-")
    .replace(/\/{2,}/g, "/")
    .replace(/\s{2,}/g, " ")
    .replace(/^[-/\s]+|[-/\s]+$/g, "");

  return rendered || `INV-${yyyy}-${String(params.sequence).padStart(4, "0")}`;
}

/**
 * Renders a linked invoice title from a pattern.
 * Supported tokens: {INV}, {CLIENT}, {DATE}, {CYCLE}, {PERIOD}
 */
export function formatLinkedInvoiceTitle(params: {
  titlePattern: string;
  invoiceNumber: string;
  billingDateYmd: string;
  billingCycle?: BillingCycle;
  periodStart?: string;
  periodEnd?: string;
  clientName?: string;
}): string {
  const inv = params.invoiceNumber.trim() || "Draft";
  const client = (params.clientName || "").trim();
  const dateLong = formatDateLong(params.billingDateYmd);
  const cycle = params.billingCycle ? getBillingCycleLabel(params.billingCycle) : "Work";
  const period =
    params.periodStart && params.periodEnd
      ? formatDateRange(params.periodStart, params.periodEnd, "short")
      : dateLong;

  let rendered = (params.titlePattern || DEFAULT_INVOICE_NUMBERING.titlePattern)
    .replace(/\{INV\}/gi, inv)
    .replace(/\{CLIENT\}/gi, client)
    .replace(/\{DATE\}/gi, dateLong)
    .replace(/\{CYCLE\}/gi, cycle)
    .replace(/\{PERIOD\}/gi, period);

  // Clean orphaned separators when {CLIENT} or another token is empty
  rendered = rendered
    .replace(/\s*[—–·|-]\s*$/g, "")
    .replace(/^\s*[—–·|-]\s*/g, "")
    .replace(/\s*[—–·|-]\s*[—–·|-]\s*/g, " - ")
    .replace(/\s{2,}/g, " ")
    .trim();

  return rendered || `Invoice ${inv}`;
}

export function computeDueDateYmd(issueDateYmd: string, paymentTermsDays: number): string {
  const cleanDays = Math.max(0, Math.round(Number(paymentTermsDays) || 0));
  return addDaysYmd(extractYmd(issueDateYmd), cleanDays);
}

export function getEffectiveInvoiceStatus(bill: Bill): EffectiveInvoiceStatus {
  const raw: InvoiceStatus = bill.status || "draft";
  if (raw === "sent" && bill.dueDate) {
    const dueYmd = extractYmd(bill.dueDate);
    if (dueYmd < todayYmd()) {
      return "overdue";
    }
  }
  return raw;
}

export function getInvoiceStatusMeta(status: EffectiveInvoiceStatus): {
  label: string;
  tone: "neutral" | "sky" | "emerald" | "rose" | "amber";
} {
  switch (status) {
    case "paid":
      return { label: "Paid", tone: "emerald" };
    case "sent":
      return { label: "Sent", tone: "sky" };
    case "overdue":
      return { label: "Overdue", tone: "rose" };
    case "void":
      return { label: "Void", tone: "amber" };
    case "draft":
    default:
      return { label: "Draft", tone: "neutral" };
  }
}

export function getBillCurrencySymbol(bill: Bill, settings: Settings): string {
  return bill.currencySymbol?.trim() || settings.currencySymbol || "$";
}

export function formatCurrencyAmount(amount: number, currencySymbol: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Math.abs(safe).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${currencySymbol}${formatted}` : `${currencySymbol}${formatted}`;
}

/**
 * Builds a clean, collision-resistant filename for exported HTML/PDF invoices,
 * e.g. "INV-2026-0041_Acme-Corp.pdf" or "INV-2026-0041.pdf".
 */
export function buildSmartExportFilename(bill: Bill, ext: "html" | "pdf"): string {
  const sanitize = (input: string) =>
    input
      .trim()
      .replace(/[<>:"/\\|?*]+/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

  const invPart = bill.invoiceNumber ? sanitize(bill.invoiceNumber) : "";
  const clientPart = bill.client?.name ? sanitize(bill.client.name).slice(0, 32) : "";
  const datePart = extractYmd(bill.date);

  const base = invPart
    ? clientPart
      ? `${invPart}_${clientPart}`
      : invPart
    : clientPart
    ? `Invoice-${datePart}_${clientPart}`
    : `bill-${datePart}`;

  return `${base}.${ext}`;
}

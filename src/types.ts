export interface CostItem {
  id: string;
  label: string;
  unitCost: number;
  quantity: number;
  unit?: string;
}

export interface Asset {
  id: string;
  name: string;
  url: string;
}

export interface Task {
  id: string;
  name: string;
  description: string;
  /** @deprecated Legacy field kept optional for backward-compatible loading of older backups/DBs. */
  clickupLink?: string;
  assets: Asset[];
  costs: CostItem[];
}

export interface TaskTemplate {
  id?: string;
  name: string;
  description: string;
  costs?: CostItem[];
  assets?: Asset[];
}

export type BillingCycle = "weekly" | "monthly" | "daily" | "custom";
export type PeriodCycleMode = "same-day" | "next-day";
export type InvoiceStatus = "draft" | "sent" | "paid" | "void";
export type EffectiveInvoiceStatus = InvoiceStatus | "overdue";
export type DiscountType = "percent" | "fixed";
export type SequenceResetPolicy = "yearly" | "monthly" | "never";

export interface BillingSchedule {
  defaultCycle: BillingCycle;
  /** 0 = Sunday .. 6 = Saturday */
  weeklyBillingDay: number;
  /** Period cycle rule for weekly bills */
  weeklyPeriodMode: PeriodCycleMode;
  /** 1..31 (29–31 clamp to the last day of shorter months) */
  monthlyBillingDay: number;
  /** Period cycle rule for monthly bills */
  monthlyPeriodMode: PeriodCycleMode;
}

export interface SenderProfile {
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  taxId?: string;
}

export interface Client {
  id: string;
  name: string;
  code?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  defaultCurrencySymbol?: string;
  defaultBillingCycle?: BillingCycle;
  defaultPaymentTermsDays?: number;
  notes?: string;
}

export interface ClientSnapshot {
  name: string;
  code?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
}

export interface InvoiceNumberingConfig {
  prefix: string;
  pattern: string;
  resetPolicy: SequenceResetPolicy;
  titlePattern: string;
  /** High-water mark of the last used sequence per scope key ("2026", "2026-12", "global") */
  sequenceCounters?: Record<string, number>;
}

export interface InvoiceDefaults {
  paymentTermsDays: number;
  taxLabel: string;
  taxRate: number;
  paymentInstructions: string;
  footerNotes: string;
}

export interface ExportOptions {
  /** @deprecated Legacy option retained optionally for old backups. */
  showTaskLinks?: boolean;
  showCostBreakdown: boolean;
  themeStyle: ExportThemeStyle;
  showLogo?: boolean;
  showSenderDetails?: boolean;
  showClientDetails?: boolean;
  showInvoiceNumber?: boolean;
  showInvoiceDate?: boolean;
  showDueDate?: boolean;
  showServicePeriod?: boolean;
  showBillingCycle?: boolean;
  showPoNumber?: boolean;
  showStatusBadge?: boolean;
  showPaymentDetails?: boolean;
  showNotes?: boolean;
  showTaskAssets?: boolean;
}

export interface NewBillOptions {
  billingCycle: BillingCycle;
  billingDate: string; // YYYY-MM-DD (Invoice Date)
  periodStart: string; // YYYY-MM-DD (Service Period Start)
  periodEnd: string;   // YYYY-MM-DD (Service Period End)
  dueDate?: string;    // YYYY-MM-DD
  clientId?: string;
  client?: ClientSnapshot;
  currencySymbol?: string;
  poNumber?: string;
}

export interface Bill {
  id: string;
  invoiceNumber?: string;
  date: string;
  dueDate?: string;
  billingCycle?: BillingCycle;
  periodStart?: string;
  periodEnd?: string;
  title: string;
  titleCustomized?: boolean;
  status?: InvoiceStatus;
  paidAt?: string;
  poNumber?: string;
  clientId?: string;
  client?: ClientSnapshot;
  currencySymbol?: string;
  discountType?: DiscountType;
  discountValue?: number;
  taxLabel?: string;
  taxRate?: number;
  paymentInstructions?: string;
  notes?: string;
  tasks: Task[];
}

export type ThemeMode = "dark" | "light" | "system";
export type DensityMode = "comfortable" | "compact";
export type ExportThemeStyle = "minimalist" | "modern" | "corporate";
export type ActiveView =
  | "dashboard"
  | "editor"
  | "history"
  | "clients"
  | "templates"
  | "settings";
export type SettingsSection = "business" | "exports" | "appearance" | "storage";

export interface Settings {
  currencySymbol: string;
  storagePath: string;
  logoPath?: string;
  theme?: ThemeMode;
  density?: DensityMode;
  uiScale?: number;
  autoCheckUpdates?: boolean;
  autoDownloadUpdates?: boolean;
  billingSchedule?: BillingSchedule;
  senderProfile?: SenderProfile;
  clients?: Client[];
  defaultClientId?: string;
  invoiceNumbering?: InvoiceNumberingConfig;
  invoiceDefaults?: InvoiceDefaults;
  exportOptions: ExportOptions;
  taskTemplates: TaskTemplate[];
}

export interface WorkspacePrefs {
  currencySymbol?: string;
  defaultClientId?: string;
  billingSchedule?: BillingSchedule;
  senderProfile?: SenderProfile;
  clients?: Client[];
  invoiceNumbering?: InvoiceNumberingConfig;
  invoiceDefaults?: InvoiceDefaults;
  exportOptions?: ExportOptions;
  taskTemplates?: TaskTemplate[];
}

export interface WorkspaceBundle {
  dbPath: string;
  dbSizeBytes: number;
  migratedBillCount: number;
  backupDir: string | null;
  workspace: WorkspacePrefs;
  history: Bill[];
}

export type ReleaseAssetKind = "installer" | "msi" | "portable" | "other";

export interface ReleaseAsset {
  name: string;
  downloadUrl: string;
  size: number;
  kind: ReleaseAssetKind;
}

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseName: string;
  releaseUrl: string;
  publishedAt: string;
  releaseNotes: string;
  recommendedAsset: ReleaseAsset | null;
  assets: ReleaseAsset[];
}

export type UpdateStatus =
  | "idle"
  | "checking"
  | "up-to-date"
  | "available"
  | "downloading"
  | "downloaded"
  | "error";

export interface UpdateDownloadProgress {
  downloaded: number;
  total: number;
  percent: number;
}

export interface BillTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
}

export function computeTaskTotal(task: Pick<Task, "costs">): number {
  return (task.costs || []).reduce(
    (sum, c) => sum + (Number(c.quantity) || 0) * (Number(c.unitCost) || 0),
    0
  );
}

export function computeTemplateTotal(tpl: TaskTemplate): number {
  return (tpl.costs || []).reduce(
    (sum, c) => sum + (Number(c.quantity) || 0) * (Number(c.unitCost) || 0),
    0
  );
}

export function computeBillSubtotal(bill: Bill): number {
  return (bill.tasks || []).reduce((sum, t) => sum + computeTaskTotal(t), 0);
}

export function computeBillTotals(bill: Bill): BillTotals {
  const subtotal = computeBillSubtotal(bill);
  const rawDiscount = Math.max(0, Number(bill.discountValue) || 0);
  const discountType: DiscountType = bill.discountType === "fixed" ? "fixed" : "percent";
  const rawDiscountAmount =
    discountType === "fixed"
      ? rawDiscount
      : (subtotal * Math.min(100, rawDiscount)) / 100;
  const discountAmount = Math.min(subtotal, Math.max(0, rawDiscountAmount));
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxRate = Math.max(0, Number(bill.taxRate) || 0);
  const taxAmount = (taxableAmount * taxRate) / 100;
  const grandTotal = taxableAmount + taxAmount;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal,
  };
}

export function computeBillTotal(bill: Bill): number {
  return computeBillTotals(bill).grandTotal;
}

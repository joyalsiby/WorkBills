export interface CostItem {
  id: string;
  label: string;
  unitCost: number;
  quantity: number;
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
  clickupLink: string;
  assets: Asset[];
  costs: CostItem[];
}

export interface TaskTemplate {
  name: string;
  description: string;
}

export interface Bill {
  id: string;
  invoiceNumber?: string;
  date: string;
  title: string;
  tasks: Task[];
}

export type ThemeMode = "dark" | "light" | "system";
export type DensityMode = "comfortable" | "compact";
export type ExportThemeStyle = "minimalist" | "modern" | "corporate";
export type ActiveView = "dashboard" | "editor" | "settings" | "history";

export interface Settings {
  currencySymbol: string;
  storagePath: string;
  logoPath?: string;
  theme?: ThemeMode;
  density?: DensityMode;
  uiScale?: number;
  autoCheckUpdates?: boolean;
  exportOptions: {
    showTaskLinks: boolean;
    showCostBreakdown: boolean;
    themeStyle: ExportThemeStyle;
  };
  taskTemplates: TaskTemplate[];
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

export function computeTaskTotal(task: Task): number {
  return (task.costs || []).reduce(
    (sum, c) => sum + (Number(c.quantity) || 0) * (Number(c.unitCost) || 0),
    0
  );
}

export function computeBillTotal(bill: Bill): number {
  return (bill.tasks || []).reduce((sum, t) => sum + computeTaskTotal(t), 0);
}

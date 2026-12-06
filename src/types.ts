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
  exportOptions: {
    showTaskLinks: boolean;
    showCostBreakdown: boolean;
    themeStyle: ExportThemeStyle;
  };
  taskTemplates: TaskTemplate[];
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

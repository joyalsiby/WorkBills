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

export interface Settings {
  currencySymbol: string;
  storagePath: string;
  logoPath?: string;
  exportOptions: {
    showTaskLinks: boolean;
    showCostBreakdown: boolean;
    themeStyle: 'minimalist' | 'modern' | 'corporate';
  };
  taskTemplates: TaskTemplate[];
}

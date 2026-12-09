export type RiskStatus = 'critical' | 'low' | 'optimal' | 'overstock';

export type DrilldownFilter = 'all' | 'stockout' | 'profit' | 'deadstock';

export interface StoreTheme {
  key: string;
  label: string;
  emoji: string;
  greeting: string;
  accentHex: string;
  accentSecondaryHex: string;
  badgeClass: string;
  glowRgba: string;
}

export interface ProductInventoryRow {
  id: string;
  sku: string;
  productName: string;
  category: string;
  storeName: string;
  currentStock: number;
  dailySales: number;
  unitPrice: number;
  lastUpdated: string; // YYYY-MM-DD
  notes: string;
  rawRowIndex: number;
}

export interface AnalyzedProduct extends ProductInventoryRow {
  stockValueInr: number;
  dailyRevenueInr: number;
  estimatedProfit14dInr: number;
  deadStockCapitalInr: number;
  daysUntilStockout: number | null;
  stockoutDate: string | null;
  stockoutLabel: string;
  safetyBufferUnits: number;
  reorderQty: number;
  reorderBudgetInr: number;
  riskStatus: RiskStatus;
  riskLabel: 'Critical (<3 Days)' | 'Low Stock (<7 Days)' | 'Optimal' | 'Overstock / Slow Moving';
  isAnomaly: boolean;
  anomalyReason: string | null;
}

export interface DepletionPoint {
  dayIndex: number;
  date: string;
  projectedStockValueInr: number;
  bufferedTargetValueInr: number;
  stockoutEventsCount: number;
  stockoutProductNames: string[];
}

export interface UrgentRestockAction {
  productId: string;
  productName: string;
  category: string;
  daysLeft: number;
  stockoutDate: string;
  reorderQty: number;
  reorderBudgetInr: number;
  riskStatus: RiskStatus;
  plainEnglishSummary: string;
}

export interface DepartmentSummary {
  name: string;
  emoji: string;
  productCount: number;
  totalStockUnits: number;
  totalStockValueInr: number;
  totalDailyRevenueInr: number;
  totalProfit14dInr: number;
  totalDeadStockCapitalInr: number;
  totalReorderBudgetInr: number;
  criticalCount: number;
  lowStockCount: number;
  criticalOrLowCount: number;
  healthScore: number; // 0-100
  healthTier: 'healthy' | 'warning' | 'critical';
  sharePercent: number;
}

export interface InventoryAnalysisResult {
  products: AnalyzedProduct[];
  referenceDate: string;
  totalStockValueInr: number;
  totalUnitsOnHand: number;
  totalDailyBurnInr: number;
  totalProjectedProfit14dInr: number;
  totalDeadStockCapitalInr: number;
  totalReorderBudgetInr: number;
  totalReorderUnits: number;
  criticalCount: number;
  lowStockCount: number;
  optimalCount: number;
  overstockCount: number;
  fastMoverCount: number;
  anomalyCount: number;
  topDepartment: DepartmentSummary | null;
  departmentBreakdown: DepartmentSummary[];
  urgentActions: UrgentRestockAction[];
  depletionSeries: DepletionPoint[];
}

export interface CsvParseSummary {
  products: ProductInventoryRow[];
  warnings: string[];
  mode: 'inventory' | 'timeseries';
  skippedRows: number;
}

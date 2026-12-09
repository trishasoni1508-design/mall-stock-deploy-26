export type RiskStatus = 'critical' | 'low' | 'optimal' | 'overstock';

export type DrilldownFilter = 'all' | 'stockout' | 'profit' | 'deadstock';

export type ActiveView =
  | { type: 'dashboard' }
  | { type: 'shop'; category: string }
  | { type: 'kpi'; mode: DrilldownFilter };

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
  unitCost: number;
  unitPrice: number;
  reorderLevel: number;
  lastUpdated: string; // YYYY-MM-DD
  notes: string;
  rawRowIndex: number;
}

export interface AnalyzedProduct extends ProductInventoryRow {
  stockValueInr: number;
  inventoryCostValueInr: number;
  dailyRevenueInr: number;
  dailyCogsInr: number;
  cogs14dInr: number;
  estimatedProfit14dInr: number;
  marginPercent: number;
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
  totalInventoryCostInr: number;
  totalDailyRevenueInr: number;
  totalCogs14dInr: number;
  totalProfit14dInr: number;
  marginPercent: number;
  totalDeadStockCapitalInr: number;
  totalReorderBudgetInr: number;
  criticalCount: number;
  lowStockCount: number;
  criticalOrLowCount: number;
  topProduct: AnalyzedProduct | null;
  healthScore: number; // 0-100
  healthTier: 'healthy' | 'warning' | 'critical';
  sharePercent: number;
}

export interface ProfitSliceInsight {
  id: string;
  label: string;
  emoji: string;
  amountInr: number;
  sharePercent: number;
  colorHex: string;
  performanceSummary: string;
  actionableStep: string;
  statusTag: 'Strong Driver' | 'Watch Margin' | 'Capital Leak' | 'Cost Base';
}

export interface ShopRecommendation {
  id: string;
  title: string;
  severity: 'critical' | 'warning' | 'opportunity';
  explanation: string;
  impactInr: number;
}

export interface InventoryAnalysisResult {
  products: AnalyzedProduct[];
  referenceDate: string;
  totalStockValueInr: number;
  totalInventoryCostInr: number;
  totalUnitsOnHand: number;
  totalDailyBurnInr: number;
  totalRevenue14dInr: number;
  totalCogs14dInr: number;
  totalProjectedProfit14dInr: number;
  overallMarginPercent: number;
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
  topProduct: AnalyzedProduct | null;
  departmentBreakdown: DepartmentSummary[];
  urgentActions: UrgentRestockAction[];
  depletionSeries: DepletionPoint[];
  recommendations: ShopRecommendation[];
}

export interface CsvParseSummary {
  products: ProductInventoryRow[];
  warnings: string[];
  mode: 'inventory' | 'timeseries';
  skippedRows: number;
}

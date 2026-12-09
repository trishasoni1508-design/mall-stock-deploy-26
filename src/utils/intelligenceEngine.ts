import type {
  AnalyzedProduct,
  DepartmentSummary,
  DepletionPoint,
  InventoryAnalysisResult,
  ProductInventoryRow,
  RiskStatus,
  UrgentRestockAction,
} from '../types/data';
import { getStoreEmoji } from './storeThemes';

const MS_PER_DAY = 86_400_000;
const SAFETY_BUFFER_DAYS = 14;
const ESTIMATED_RETAIL_MARGIN = 0.28; // 28% gross retail margin for projected 14-day profit

/**
 * Formats currency values in Indian Rupees (₹) using the Indian numbering system (en-IN).
 */
export function formatCurrency(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}₹${abs.toLocaleString('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function addDaysToIsoDate(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d) + daysToAdd * MS_PER_DAY;
  const next = new Date(utc);
  const yy = next.getUTCFullYear();
  const mm = String(next.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(next.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function classifyRiskStatus(daysUntilStockout: number | null): {
  riskStatus: RiskStatus;
  riskLabel: AnalyzedProduct['riskLabel'];
} {
  if (daysUntilStockout === null || daysUntilStockout >= 30) {
    return {
      riskStatus: 'overstock',
      riskLabel: 'Overstock / Slow Moving',
    };
  }
  if (daysUntilStockout < 3) {
    return {
      riskStatus: 'critical',
      riskLabel: 'Critical (<3 Days)',
    };
  }
  if (daysUntilStockout < 7) {
    return {
      riskStatus: 'low',
      riskLabel: 'Low Stock (<7 Days)',
    };
  }
  return {
    riskStatus: 'optimal',
    riskLabel: 'Optimal',
  };
}

export function calculateMean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function calculateStdDev(values: number[], providedMean?: number): number {
  if (values.length <= 1) return 0;
  const mean = providedMean ?? calculateMean(values);
  const sumSq = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
  return Math.sqrt(sumSq / (values.length - 1));
}

export function analyzeSingleProduct(
  row: ProductInventoryRow,
  referenceDate: string,
  avgStockValueInr: number,
  stockValueStdDev: number
): AnalyzedProduct {
  const safeStock = Math.max(0, row.currentStock);
  const safeVelocity = Math.max(0, row.dailySales);
  const safePrice = Math.max(0, row.unitPrice);

  const stockValueInr = Math.round(safeStock * safePrice);
  const dailyRevenueInr = Math.round(safeVelocity * safePrice);
  const estimatedProfit14dInr = Math.round(dailyRevenueInr * SAFETY_BUFFER_DAYS * ESTIMATED_RETAIL_MARGIN);

  let daysUntilStockout: number | null = null;
  let stockoutDate: string | null = null;
  let stockoutLabel = 'No active daily sales';

  if (safeVelocity > 0) {
    const rawDays = safeStock / safeVelocity;
    daysUntilStockout = Number(rawDays.toFixed(1));
    const wholeDays = Math.max(0, Math.ceil(rawDays));
    stockoutDate = addDaysToIsoDate(referenceDate, wholeDays);
    const daysText = Number.isInteger(daysUntilStockout)
      ? String(daysUntilStockout)
      : daysUntilStockout.toFixed(1);
    stockoutLabel = `Exhausts in ${daysText} day${daysUntilStockout === 1 ? '' : 's'} (${stockoutDate})`;
  }

  const safetyBufferUnits = Math.ceil(safeVelocity * SAFETY_BUFFER_DAYS);
  const reorderQty = Math.max(0, safetyBufferUnits - safeStock);
  const reorderBudgetInr = Math.round(reorderQty * safePrice);

  const { riskStatus, riskLabel } = classifyRiskStatus(daysUntilStockout);

  // Dead-stock capital: capital tied up in overstock / slow-moving products
  const deadStockCapitalInr = riskStatus === 'overstock' ? stockValueInr : 0;

  const zScore = stockValueStdDev > 1e-6 ? (stockValueInr - avgStockValueInr) / stockValueStdDev : 0;
  let isAnomaly = false;
  let anomalyReason: string | null = null;

  if (riskStatus === 'critical' && daysUntilStockout !== null && stockoutDate) {
    isAnomaly = true;
    anomalyReason = `Critical Shortage: Only ${safeStock} units left (${safeVelocity}/day sales) — ${stockoutLabel}. Order +${reorderQty} units (${formatCurrency(reorderBudgetInr)}) for a 14-day buffer.`;
  } else if (zScore >= 2.0 || riskStatus === 'overstock') {
    isAnomaly = true;
    anomalyReason = `Dead-Stock / Capital Lock: ${formatCurrency(stockValueInr)} tied up in ${safeStock} units (${daysUntilStockout ? `${daysUntilStockout} days of supply` : 'slow moving'}). Pause reorders to unlock working capital.`;
  }

  return {
    ...row,
    stockValueInr,
    dailyRevenueInr,
    estimatedProfit14dInr,
    deadStockCapitalInr,
    daysUntilStockout,
    stockoutDate,
    stockoutLabel,
    safetyBufferUnits,
    reorderQty,
    reorderBudgetInr,
    riskStatus,
    riskLabel,
    isAnomaly,
    anomalyReason,
  };
}

export function buildDepletionSeries(
  products: AnalyzedProduct[],
  referenceDate: string,
  horizonDays = 7
): DepletionPoint[] {
  const points: DepletionPoint[] = [];
  const previouslyExhausted = new Set<string>();

  for (let dayIndex = 0; dayIndex <= horizonDays; dayIndex += 1) {
    const date = addDaysToIsoDate(referenceDate, dayIndex);
    let projectedStockValueInr = 0;
    let bufferedTargetValueInr = 0;
    const newlyExhaustedNames: string[] = [];

    for (const p of products) {
      const remainingCurrent = Math.max(0, p.currentStock - p.dailySales * dayIndex);
      projectedStockValueInr += remainingCurrent * p.unitPrice;

      const bufferedStart = Math.max(p.currentStock, p.safetyBufferUnits);
      const remainingBuffered = Math.max(0, bufferedStart - p.dailySales * dayIndex);
      bufferedTargetValueInr += remainingBuffered * p.unitPrice;

      if (p.dailySales > 0 && remainingCurrent <= 0 && !previouslyExhausted.has(p.id)) {
        previouslyExhausted.add(p.id);
        newlyExhaustedNames.push(p.productName);
      }
    }

    points.push({
      dayIndex,
      date,
      projectedStockValueInr: Math.round(projectedStockValueInr),
      bufferedTargetValueInr: Math.round(bufferedTargetValueInr),
      stockoutEventsCount: newlyExhaustedNames.length,
      stockoutProductNames: newlyExhaustedNames,
    });
  }

  return points;
}

/**
 * Runs the complete Mall Store Intelligence pipeline across all products (or a filtered store subset).
 */
export function runInventoryAnalysis(
  rawProducts: ProductInventoryRow[],
  referenceDate = '2026-12-09'
): InventoryAnalysisResult {
  if (rawProducts.length === 0) {
    return {
      products: [],
      referenceDate,
      totalStockValueInr: 0,
      totalUnitsOnHand: 0,
      totalDailyBurnInr: 0,
      totalProjectedProfit14dInr: 0,
      totalDeadStockCapitalInr: 0,
      totalReorderBudgetInr: 0,
      totalReorderUnits: 0,
      criticalCount: 0,
      lowStockCount: 0,
      optimalCount: 0,
      overstockCount: 0,
      fastMoverCount: 0,
      anomalyCount: 0,
      topDepartment: null,
      departmentBreakdown: [],
      urgentActions: [],
      depletionSeries: [],
    };
  }

  const effectiveRefDate =
    rawProducts
      .map((p) => p.lastUpdated)
      .filter(Boolean)
      .sort()
      .pop() ?? referenceDate;

  const rawValues = rawProducts.map((p) => Math.max(0, p.currentStock) * Math.max(0, p.unitPrice));
  const avgValue = calculateMean(rawValues);
  const valueStdDev = calculateStdDev(rawValues, avgValue);

  const products = rawProducts
    .map((row) => analyzeSingleProduct(row, effectiveRefDate, avgValue, valueStdDev))
    .sort((a, b) => {
      const aDays = a.daysUntilStockout ?? Number.POSITIVE_INFINITY;
      const bDays = b.daysUntilStockout ?? Number.POSITIVE_INFINITY;
      return aDays - bDays || b.reorderBudgetInr - a.reorderBudgetInr;
    });

  const totalStockValueInr = products.reduce((s, p) => s + p.stockValueInr, 0);
  const totalUnitsOnHand = products.reduce((s, p) => s + Math.max(0, p.currentStock), 0);
  const totalDailyBurnInr = products.reduce((s, p) => s + p.dailyRevenueInr, 0);
  const totalProjectedProfit14dInr = products.reduce((s, p) => s + p.estimatedProfit14dInr, 0);
  const totalDeadStockCapitalInr = products.reduce((s, p) => s + p.deadStockCapitalInr, 0);
  const totalReorderBudgetInr = products.reduce((s, p) => s + p.reorderBudgetInr, 0);
  const totalReorderUnits = products.reduce((s, p) => s + p.reorderQty, 0);

  const criticalCount = products.filter((p) => p.riskStatus === 'critical').length;
  const lowStockCount = products.filter((p) => p.riskStatus === 'low').length;
  const optimalCount = products.filter((p) => p.riskStatus === 'optimal').length;
  const overstockCount = products.filter((p) => p.riskStatus === 'overstock').length;
  const fastMoverCount = products.filter((p) => p.riskStatus !== 'overstock').length;
  const anomalyCount = products.filter((p) => p.isAnomaly).length;

  // Store / Department aggregation
  const deptMap = new Map<string, DepartmentSummary>();
  for (const p of products) {
    const existing = deptMap.get(p.category) ?? {
      name: p.category,
      emoji: getStoreEmoji(p.category),
      productCount: 0,
      totalStockUnits: 0,
      totalStockValueInr: 0,
      totalDailyRevenueInr: 0,
      totalProfit14dInr: 0,
      totalDeadStockCapitalInr: 0,
      totalReorderBudgetInr: 0,
      criticalCount: 0,
      lowStockCount: 0,
      criticalOrLowCount: 0,
      healthScore: 100,
      healthTier: 'healthy' as const,
      sharePercent: 0,
    };
    existing.productCount += 1;
    existing.totalStockUnits += Math.max(0, p.currentStock);
    existing.totalStockValueInr += p.stockValueInr;
    existing.totalDailyRevenueInr += p.dailyRevenueInr;
    existing.totalProfit14dInr += p.estimatedProfit14dInr;
    existing.totalDeadStockCapitalInr += p.deadStockCapitalInr;
    existing.totalReorderBudgetInr += p.reorderBudgetInr;
    if (p.riskStatus === 'critical') existing.criticalCount += 1;
    if (p.riskStatus === 'low') existing.lowStockCount += 1;
    if (p.riskStatus === 'critical' || p.riskStatus === 'low') {
      existing.criticalOrLowCount += 1;
    }
    deptMap.set(p.category, existing);
  }

  const totalValueSafe = totalStockValueInr || 1;
  const departmentBreakdown = Array.from(deptMap.values())
    .map((d) => {
      const penalty = d.criticalCount * 38 + d.lowStockCount * 16;
      const healthScore = Math.max(15, Math.min(100, 100 - penalty));
      const healthTier: DepartmentSummary['healthTier'] =
        d.criticalCount > 0 ? 'critical' : d.lowStockCount > 0 ? 'warning' : 'healthy';

      return {
        ...d,
        healthScore,
        healthTier,
        sharePercent: (d.totalStockValueInr / totalValueSafe) * 100,
      };
    })
    .sort((a, b) => b.totalProfit14dInr - a.totalProfit14dInr);

  const topDepartment = departmentBreakdown[0] ?? null;

  const urgentActions: UrgentRestockAction[] = products
    .filter((p) => p.reorderQty > 0 && p.daysUntilStockout !== null && p.stockoutDate !== null)
    .slice(0, 3)
    .map((p) => {
      const daysLeft = p.daysUntilStockout!;
      const stockoutDate = p.stockoutDate!;
      const urgencyLead =
        p.riskStatus === 'critical'
          ? 'Immediate restock needed:'
          : 'Restock soon:';
      return {
        productId: p.id,
        productName: p.productName,
        category: p.category,
        daysLeft,
        stockoutDate,
        reorderQty: p.reorderQty,
        reorderBudgetInr: p.reorderBudgetInr,
        riskStatus: p.riskStatus,
        plainEnglishSummary: `${urgencyLead} ${p.productName} (${p.category}) exhausts in ${daysLeft} day${daysLeft === 1 ? '' : 's'} (${stockoutDate}). Order +${p.reorderQty.toLocaleString('en-IN')} units (${formatCurrency(p.reorderBudgetInr)}) for a 14-day safety buffer.`,
      };
    });

  const depletionSeries = buildDepletionSeries(products, effectiveRefDate, 7);

  return {
    products,
    referenceDate: effectiveRefDate,
    totalStockValueInr,
    totalUnitsOnHand,
    totalDailyBurnInr,
    totalProjectedProfit14dInr,
    totalDeadStockCapitalInr,
    totalReorderBudgetInr,
    totalReorderUnits,
    criticalCount,
    lowStockCount,
    optimalCount,
    overstockCount,
    fastMoverCount,
    anomalyCount,
    topDepartment,
    departmentBreakdown,
    urgentActions,
    depletionSeries,
  };
}

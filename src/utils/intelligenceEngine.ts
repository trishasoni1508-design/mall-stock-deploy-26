import type {
  AnalyzedProduct,
  DepartmentSummary,
  DepletionPoint,
  InventoryAnalysisResult,
  ProductInventoryRow,
  ProfitSliceInsight,
  RiskStatus,
  ShopRecommendation,
  UrgentRestockAction,
} from '../types/data';
import { getStoreEmoji } from './storeThemes';

const MS_PER_DAY = 86_400_000;
const SAFETY_BUFFER_DAYS = 14;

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
  const safeCost = Math.max(0, row.unitCost);

  const stockValueInr = Math.round(safeStock * safePrice);
  const inventoryCostValueInr = Math.round(safeStock * safeCost);
  const dailyRevenueInr = Math.round(safeVelocity * safePrice);
  const dailyCogsInr = Math.round(safeVelocity * safeCost);
  const cogs14dInr = Math.round(dailyCogsInr * SAFETY_BUFFER_DAYS);
  const estimatedProfit14dInr = Math.round((safePrice - safeCost) * safeVelocity * SAFETY_BUFFER_DAYS);
  const marginPercent = safePrice > 0 ? Number((((safePrice - safeCost) / safePrice) * 100).toFixed(1)) : 0;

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
  const reorderBudgetInr = Math.round(reorderQty * safeCost);

  const { riskStatus, riskLabel } = classifyRiskStatus(daysUntilStockout);
  const deadStockCapitalInr = riskStatus === 'overstock' ? inventoryCostValueInr : 0;

  const zScore = stockValueStdDev > 1e-6 ? (stockValueInr - avgStockValueInr) / stockValueStdDev : 0;
  let isAnomaly = false;
  let anomalyReason: string | null = null;

  if (riskStatus === 'critical' && daysUntilStockout !== null && stockoutDate) {
    isAnomaly = true;
    anomalyReason = `Critical Shortage: Only ${safeStock} units left (${safeVelocity}/day sales) — ${stockoutLabel}. Order +${reorderQty} units (${formatCurrency(reorderBudgetInr)} at cost) for a 14-day buffer.`;
  } else if (zScore >= 2.0 || riskStatus === 'overstock') {
    isAnomaly = true;
    anomalyReason = `Dead-Stock / Capital Lock: ${formatCurrency(deadStockCapitalInr || inventoryCostValueInr)} cost tied up in ${safeStock} units (${daysUntilStockout ? `${daysUntilStockout} days cover` : 'slow moving'}). Pause reorders or discount 10-15%.`;
  }

  return {
    ...row,
    stockValueInr,
    inventoryCostValueInr,
    dailyRevenueInr,
    dailyCogsInr,
    cogs14dInr,
    estimatedProfit14dInr,
    marginPercent,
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

function buildRecommendations(products: AnalyzedProduct[]): ShopRecommendation[] {
  const recs: ShopRecommendation[] = [];

  const criticalItems = products.filter((p) => p.riskStatus === 'critical');
  for (const item of criticalItems.slice(0, 2)) {
    recs.push({
      id: `rec-crit-${item.id}`,
      title: `Prevent Stockout Loss on ${item.productName}`,
      severity: 'critical',
      explanation: `Selling ${item.dailySales} units/day with only ${item.currentStock} left (${item.stockoutLabel}). Running out will forfeit ${formatCurrency(item.estimatedProfit14dInr)} in 14-day net profit (${item.marginPercent}% margin).`,
      impactInr: item.estimatedProfit14dInr,
    });
  }

  const deadItems = products
    .filter((p) => p.deadStockCapitalInr > 0)
    .sort((a, b) => b.deadStockCapitalInr - a.deadStockCapitalInr);
  if (deadItems[0]) {
    const d = deadItems[0];
    recs.push({
      id: `rec-dead-${d.id}`,
      title: `Unlock Capital Trapped in ${d.productName}`,
      severity: 'warning',
      explanation: `${formatCurrency(d.deadStockCapitalInr)} in inventory cost is sitting idle across ${d.currentStock} units (${d.daysUntilStockout ?? '45+'} days supply at ${d.dailySales}/day, ${d.marginPercent}% margin). Bundle or run a 15% promo to convert slow stock into cash.`,
      impactInr: d.deadStockCapitalInr,
    });
  }

  const topProfitItem = [...products].sort(
    (a, b) => b.estimatedProfit14dInr - a.estimatedProfit14dInr
  )[0];
  if (topProfitItem && topProfitItem.estimatedProfit14dInr > 0) {
    recs.push({
      id: `rec-opp-${topProfitItem.id}`,
      title: `Scale High-Margin Leader: ${topProfitItem.productName}`,
      severity: 'opportunity',
      explanation: `Generates ${formatCurrency(topProfitItem.estimatedProfit14dInr)} net profit over 14 days at a strong ${topProfitItem.marginPercent}% margin (${topProfitItem.dailySales} units/day). Prioritize front-shelf placement and auto-replenish before dipping below ${topProfitItem.reorderLevel} units.`,
      impactInr: topProfitItem.estimatedProfit14dInr,
    });
  }

  return recs;
}

const SLICE_PALETTE = [
  '#22d3ee',
  '#a855f7',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#38bdf8',
  '#f43f5e',
  '#84cc16',
  '#8b5cf6',
  '#fb923c',
];

/**
 * Generates interactive pie-slice insights for the Main Dashboard (comparing all mall categories).
 */
export function buildMallCategoryProfitSlices(
  departments: DepartmentSummary[]
): ProfitSliceInsight[] {
  const totalProfit = departments.reduce((s, d) => s + Math.max(0, d.totalProfit14dInr), 0) || 1;

  return departments.map((dept, idx) => {
    const sharePercent = Number(((Math.max(0, dept.totalProfit14dInr) / totalProfit) * 100).toFixed(1));
    const hasDeadStockLeak = dept.totalDeadStockCapitalInr > dept.totalProfit14dInr * 0.8;
    const hasCriticalRisk = dept.criticalCount > 0;

    let statusTag: ProfitSliceInsight['statusTag'] = 'Strong Driver';
    let performanceSummary = `${dept.emoji} ${dept.name} contributes ${formatCurrency(dept.totalProfit14dInr)} (${sharePercent}% of total mall profit) across ${dept.productCount} SKUs at a ${dept.marginPercent}% net margin.`;
    let actionableStep = `Protect shelf availability for ${dept.topProduct?.productName ?? dept.name} and keep 14-day stock buffers funded (${formatCurrency(dept.totalReorderBudgetInr)}).`;

    if (hasCriticalRisk && hasDeadStockLeak) {
      statusTag = 'Capital Leak';
      performanceSummary = `${dept.emoji} ${dept.name} generates ${formatCurrency(dept.totalProfit14dInr)} (${sharePercent}% share) at ${dept.marginPercent}% margin, but ${dept.criticalCount} critical stockout(s) and ${formatCurrency(dept.totalDeadStockCapitalInr)} in slow stock are hurting efficiency.`;
      actionableStep = `Allocate ${formatCurrency(dept.totalReorderBudgetInr)} to urgent SKUs immediately while discounting overstocked items by 10–15% to free trapped cash.`;
    } else if (hasCriticalRisk) {
      statusTag = 'Watch Margin';
      performanceSummary = `${dept.emoji} ${dept.name} drives ${formatCurrency(dept.totalProfit14dInr)} (${sharePercent}% profit share) at ${dept.marginPercent}% margin, yet ${dept.criticalCount} fast-moving SKU(s) face stockout within 3 days.`;
      actionableStep = `Issue a Purchase Order for ${formatCurrency(dept.totalReorderBudgetInr)} today so high-velocity sales do not stall.`;
    } else if (hasDeadStockLeak) {
      statusTag = 'Capital Leak';
      performanceSummary = `${dept.emoji} ${dept.name} brings ${formatCurrency(dept.totalProfit14dInr)} (${sharePercent}% share), but ${formatCurrency(dept.totalDeadStockCapitalInr)} is locked in slow-moving stock.`;
      actionableStep = `Pause new purchases on slow SKUs and bundle them with top seller ${dept.topProduct?.productName ?? 'items'} to improve turnover.`;
    }

    return {
      id: dept.name,
      label: dept.name,
      emoji: dept.emoji,
      amountInr: dept.totalProfit14dInr,
      sharePercent,
      colorHex: SLICE_PALETTE[idx % SLICE_PALETTE.length],
      performanceSummary,
      actionableStep,
      statusTag,
    };
  });
}

/**
 * Generates interactive pie-slice insights for an Individual Shop Page (Net Profit vs COGS vs Dead-Stock Loss).
 */
export function buildShopPnLSlices(
  analysis: InventoryAnalysisResult,
  shopName: string
): ProfitSliceInsight[] {
  const netProfit = Math.max(0, analysis.totalProjectedProfit14dInr);
  const cogs = Math.max(0, analysis.totalCogs14dInr);
  const deadStock = Math.max(0, analysis.totalDeadStockCapitalInr);
  const totalPool = netProfit + cogs + deadStock || 1;

  const pct = (v: number) => Number(((v / totalPool) * 100).toFixed(1));

  return [
    {
      id: 'net-profit',
      label: '14-Day Net Profit',
      emoji: '📈',
      amountInr: netProfit,
      sharePercent: pct(netProfit),
      colorHex: '#10b981',
      statusTag: analysis.overallMarginPercent >= 30 ? 'Strong Driver' : 'Watch Margin',
      performanceSummary: `${shopName} earns ${formatCurrency(netProfit)} in 14-day net profit (${pct(netProfit)}% of total financial flow) with an average ${analysis.overallMarginPercent}% retail margin.`,
      actionableStep:
        analysis.criticalCount > 0
          ? `Restock ${analysis.criticalCount} critical SKU(s) right away to protect ${formatCurrency(netProfit)} in projected margin.`
          : `Scale promotions on ${analysis.topProduct?.productName ?? 'top performers'} (${analysis.topProduct?.marginPercent ?? analysis.overallMarginPercent}% margin) to grow net profit.`,
    },
    {
      id: 'cogs',
      label: 'COGS / Inventory Cost',
      emoji: '🏭',
      amountInr: cogs,
      sharePercent: pct(cogs),
      colorHex: '#38bdf8',
      statusTag: 'Cost Base',
      performanceSummary: `Wholesale Cost of Goods Sold over 14 days is ${formatCurrency(cogs)} (${pct(cogs)}% of financial flow) against ${formatCurrency(analysis.totalRevenue14dInr)} projected sales revenue.`,
      actionableStep: `Negotiate 3–5% bulk supplier rebates on top-selling ${shopName} SKUs to shift ${formatCurrency(Math.round(cogs * 0.04))} directly into Net Profit.`,
    },
    {
      id: 'dead-stock',
      label: 'Dead-Stock Capital Loss Risk',
      emoji: '📉',
      amountInr: deadStock,
      sharePercent: pct(deadStock),
      colorHex: '#f43f5e',
      statusTag: deadStock > 0 ? 'Capital Leak' : 'Strong Driver',
      performanceSummary:
        deadStock > 0
          ? `${formatCurrency(deadStock)} (${pct(deadStock)}% share) is tied up in ${analysis.overstockCount} slow-moving SKU(s) carrying 30+ days of unsold inventory.`
          : `Zero dead-stock capital loss in ${shopName}! All SKUs are turning over efficiently within healthy timelines.`,
      actionableStep:
        deadStock > 0
          ? `Launch a weekend clearance bundle to recover ${formatCurrency(deadStock)} and reinvest into fast-moving items.`
          : `Maintain current reorder discipline to keep working capital lean.`,
    },
  ];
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
      totalInventoryCostInr: 0,
      totalUnitsOnHand: 0,
      totalDailyBurnInr: 0,
      totalRevenue14dInr: 0,
      totalCogs14dInr: 0,
      totalProjectedProfit14dInr: 0,
      overallMarginPercent: 0,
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
      topProduct: null,
      departmentBreakdown: [],
      urgentActions: [],
      depletionSeries: [],
      recommendations: [],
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
  const totalInventoryCostInr = products.reduce((s, p) => s + p.inventoryCostValueInr, 0);
  const totalUnitsOnHand = products.reduce((s, p) => s + Math.max(0, p.currentStock), 0);
  const totalDailyBurnInr = products.reduce((s, p) => s + p.dailyRevenueInr, 0);
  const totalRevenue14dInr = totalDailyBurnInr * SAFETY_BUFFER_DAYS;
  const totalCogs14dInr = products.reduce((s, p) => s + p.cogs14dInr, 0);
  const totalProjectedProfit14dInr = products.reduce((s, p) => s + p.estimatedProfit14dInr, 0);
  const overallMarginPercent =
    totalRevenue14dInr > 0
      ? Number(((totalProjectedProfit14dInr / totalRevenue14dInr) * 100).toFixed(1))
      : 0;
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
      totalInventoryCostInr: 0,
      totalDailyRevenueInr: 0,
      totalCogs14dInr: 0,
      totalProfit14dInr: 0,
      marginPercent: 0,
      totalDeadStockCapitalInr: 0,
      totalReorderBudgetInr: 0,
      criticalCount: 0,
      lowStockCount: 0,
      criticalOrLowCount: 0,
      topProduct: null as AnalyzedProduct | null,
      healthScore: 100,
      healthTier: 'healthy' as const,
      sharePercent: 0,
    };
    existing.productCount += 1;
    existing.totalStockUnits += Math.max(0, p.currentStock);
    existing.totalStockValueInr += p.stockValueInr;
    existing.totalInventoryCostInr += p.inventoryCostValueInr;
    existing.totalDailyRevenueInr += p.dailyRevenueInr;
    existing.totalCogs14dInr += p.cogs14dInr;
    existing.totalProfit14dInr += p.estimatedProfit14dInr;
    existing.totalDeadStockCapitalInr += p.deadStockCapitalInr;
    existing.totalReorderBudgetInr += p.reorderBudgetInr;
    if (p.riskStatus === 'critical') existing.criticalCount += 1;
    if (p.riskStatus === 'low') existing.lowStockCount += 1;
    if (p.riskStatus === 'critical' || p.riskStatus === 'low') {
      existing.criticalOrLowCount += 1;
    }
    if (!existing.topProduct || p.estimatedProfit14dInr > existing.topProduct.estimatedProfit14dInr) {
      existing.topProduct = p;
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
      const deptRev14d = d.totalDailyRevenueInr * SAFETY_BUFFER_DAYS;
      const marginPercent =
        deptRev14d > 0 ? Number(((d.totalProfit14dInr / deptRev14d) * 100).toFixed(1)) : 0;

      return {
        ...d,
        marginPercent,
        healthScore,
        healthTier,
        sharePercent: (d.totalStockValueInr / totalValueSafe) * 100,
      };
    })
    .sort((a, b) => b.totalProfit14dInr - a.totalProfit14dInr);

  const topDepartment = departmentBreakdown[0] ?? null;
  const topProduct =
    [...products].sort((a, b) => b.estimatedProfit14dInr - a.estimatedProfit14dInr)[0] ?? null;

  const urgentActions: UrgentRestockAction[] = products
    .filter((p) => p.reorderQty > 0 && p.daysUntilStockout !== null && p.stockoutDate !== null)
    .slice(0, 3)
    .map((p) => {
      const daysLeft = p.daysUntilStockout!;
      const stockoutDate = p.stockoutDate!;
      const urgencyLead =
        p.riskStatus === 'critical' ? 'Immediate restock needed:' : 'Restock soon:';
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
  const recommendations = buildRecommendations(products);

  return {
    products,
    referenceDate: effectiveRefDate,
    totalStockValueInr,
    totalInventoryCostInr,
    totalUnitsOnHand,
    totalDailyBurnInr,
    totalRevenue14dInr,
    totalCogs14dInr,
    totalProjectedProfit14dInr,
    overallMarginPercent,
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
    topProduct,
    departmentBreakdown,
    urgentActions,
    depletionSeries,
    recommendations,
  };
}

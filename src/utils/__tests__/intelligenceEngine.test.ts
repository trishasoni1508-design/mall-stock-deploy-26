import { describe, expect, it } from 'vitest';
import type { ProductInventoryRow } from '../../types/data';
import {
  addDaysToIsoDate,
  buildMallCategoryProfitSlices,
  buildShopPnLSlices,
  classifyRiskStatus,
  formatCurrency,
  runInventoryAnalysis,
} from '../intelligenceEngine';
import { getSampleMallInventoryData } from '../sampleData';
import { getStoreTheme, registerCustomStoreEmoji } from '../storeThemes';

function makeProduct(overrides: Partial<ProductInventoryRow>): ProductInventoryRow {
  return {
    id: 'prod-1',
    sku: 'TEST-101',
    productName: 'Test Mall Item',
    category: 'Fashion',
    storeName: 'Zara Atrium',
    currentStock: 50,
    dailySales: 10,
    unitCost: 350,
    unitPrice: 500,
    reorderLevel: 70,
    lastUpdated: '2026-12-09',
    notes: 'Test note',
    rawRowIndex: 2,
    ...overrides,
  };
}

describe('8-Store Mall Inventory, COGS, Profit & Stockout Engine', () => {
  it('formats Indian Rupees (₹) using Indian numbering system', () => {
    expect(formatCurrency(145000)).toBe('₹1,45,000');
    expect(formatCurrency(285000)).toBe('₹2,85,000');
    expect(formatCurrency(90720)).toBe('₹90,720');
  });

  it('computes exact stockout days/date, COGS, 14-day net profit, and reorder cost', () => {
    const prod = makeProduct({
      currentStock: 26,
      dailySales: 13,
      unitCost: 1750,
      unitPrice: 2800,
      lastUpdated: '2026-12-09',
    });

    const result = runInventoryAnalysis([prod], '2026-12-09');
    const item = result.products[0];

    expect(item.daysUntilStockout).toBe(2);
    expect(item.stockoutDate).toBe('2026-12-11');
    expect(item.stockoutLabel).toBe('Exhausts in 2 days (2026-12-11)');
    expect(item.safetyBufferUnits).toBe(182);
    expect(item.reorderQty).toBe(156);
    expect(item.reorderBudgetInr).toBe(156 * 1750); // Wholesale reorder cost
    expect(item.estimatedProfit14dInr).toBe((2800 - 1750) * 13 * 14);
    expect(item.cogs14dInr).toBe(1750 * 13 * 14);
    expect(item.riskStatus).toBe('critical');
  });

  it('tracks dead-stock capital at wholesale cost for slow-moving items', () => {
    const slowItem = makeProduct({
      currentStock: 140,
      dailySales: 3,
      unitCost: 3950,
      unitPrice: 5400,
    });
    const result = runInventoryAnalysis([slowItem], '2026-12-09');
    expect(result.products[0].riskStatus).toBe('overstock');
    expect(result.products[0].deadStockCapitalInr).toBe(140 * 3950);
    expect(result.totalDeadStockCapitalInr).toBe(140 * 3950);
  });

  it('classifies all four Risk & Velocity Status badges accurately', () => {
    expect(classifyRiskStatus(2).riskLabel).toBe('Critical (<3 Days)');
    expect(classifyRiskStatus(5).riskLabel).toBe('Low Stock (<7 Days)');
    expect(classifyRiskStatus(15).riskLabel).toBe('Optimal');
    expect(classifyRiskStatus(45).riskLabel).toBe('Overstock / Slow Moving');
    expect(classifyRiskStatus(null).riskLabel).toBe('Overstock / Slow Moving');
  });

  it('builds 7-day projected depletion curve with stockout day markers', () => {
    const prod = makeProduct({
      productName: 'Fast Item',
      currentStock: 20,
      dailySales: 10,
      unitCost: 700,
      unitPrice: 1000,
      lastUpdated: '2026-12-09',
    });

    const result = runInventoryAnalysis([prod], '2026-12-09');
    expect(result.depletionSeries).toHaveLength(8);
    expect(result.depletionSeries[0].projectedStockValueInr).toBe(20000);
    expect(result.depletionSeries[2].projectedStockValueInr).toBe(0);
    expect(result.depletionSeries[2].stockoutEventsCount).toBe(1);
    expect(result.depletionSeries[7].date).toBe(addDaysToIsoDate('2026-12-09', 7));
  });

  it('analyzes all 8 mall store categories (32 SKUs) and builds pie-slice profit insights', () => {
    const sample = getSampleMallInventoryData();
    const result = runInventoryAnalysis(sample);

    expect(result.products).toHaveLength(32);
    expect(result.departmentBreakdown.map((d) => d.name).sort()).toEqual([
      'Beauty',
      'DIY & Hardware',
      'Electronics',
      'Fashion',
      'Footwear',
      'Grocery & Gourmet',
      'Kids & Toys',
      'Sports & Fitness',
    ]);

    const mallSlices = buildMallCategoryProfitSlices(result.departmentBreakdown);
    expect(mallSlices).toHaveLength(8);
    expect(mallSlices[0].sharePercent).toBeGreaterThan(0);
    expect(mallSlices[0].performanceSummary).toContain('₹');

    const diySubset = sample.filter((p) => p.category === 'DIY & Hardware');
    const diyAnalysis = runInventoryAnalysis(diySubset);
    const shopSlices = buildShopPnLSlices(diyAnalysis, 'DIY & Hardware');
    expect(shopSlices).toHaveLength(3);
    expect(shopSlices.map((s) => s.label)).toEqual([
      '14-Day Net Profit',
      'COGS / Inventory Cost',
      'Dead-Stock Capital Loss Risk',
    ]);
  });

  it('supports custom registered shop categories and emojis dynamically', () => {
    registerCustomStoreEmoji('Luxury Watches', '⌚');
    const theme = getStoreTheme('Luxury Watches');
    expect(theme.emoji).toBe('⌚');
    expect(theme.greeting).toContain('Luxury Watches');
  });
});

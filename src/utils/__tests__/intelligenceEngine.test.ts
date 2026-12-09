import { describe, expect, it } from 'vitest';
import type { ProductInventoryRow } from '../../types/data';
import {
  addDaysToIsoDate,
  classifyRiskStatus,
  formatCurrency,
  runInventoryAnalysis,
} from '../intelligenceEngine';
import { getSampleMallInventoryData } from '../sampleData';
import { getStoreTheme } from '../storeThemes';

function makeProduct(overrides: Partial<ProductInventoryRow>): ProductInventoryRow {
  return {
    id: 'prod-1',
    sku: 'TEST-101',
    productName: 'Test Mall Item',
    category: 'Fashion',
    storeName: 'Zara Atrium',
    currentStock: 50,
    dailySales: 10,
    unitPrice: 500,
    lastUpdated: '2026-12-09',
    notes: 'Test note',
    rawRowIndex: 2,
    ...overrides,
  };
}

describe('3D Mall Stock Intelligence Engine (Profit, Dead-Stock & Stockout Forecast)', () => {
  it('formats Indian Rupees (₹) using Indian numbering system', () => {
    expect(formatCurrency(145000)).toBe('₹1,45,000');
    expect(formatCurrency(285000)).toBe('₹2,85,000');
    expect(formatCurrency(90720)).toBe('₹90,720');
  });

  it('computes stockout days/date, 14-day reorder budget, and projected profit', () => {
    const prod = makeProduct({
      currentStock: 26,
      dailySales: 13,
      unitPrice: 2800,
      lastUpdated: '2026-12-09',
    });

    const result = runInventoryAnalysis([prod], '2026-12-09');
    const item = result.products[0];

    expect(item.daysUntilStockout).toBe(2);
    expect(item.stockoutDate).toBe('2026-12-11');
    expect(item.stockoutLabel).toBe('Exhausts in 2 days (2026-12-11)');
    expect(item.safetyBufferUnits).toBe(182); // 13 * 14
    expect(item.reorderQty).toBe(156); // 182 - 26
    expect(item.reorderBudgetInr).toBe(436800); // 156 * 2800
    expect(item.estimatedProfit14dInr).toBe(Math.round(13 * 2800 * 14 * 0.28));
    expect(item.riskStatus).toBe('critical');
    expect(item.riskLabel).toBe('Critical (<3 Days)');
  });

  it('tracks dead-stock capital risk for slow-moving/overstocked items', () => {
    const slowItem = makeProduct({
      currentStock: 140,
      dailySales: 3,
      unitPrice: 5400,
    });
    const result = runInventoryAnalysis([slowItem], '2026-12-09');
    expect(result.products[0].riskStatus).toBe('overstock');
    expect(result.products[0].deadStockCapitalInr).toBe(756000);
    expect(result.totalDeadStockCapitalInr).toBe(756000);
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

  it('analyzes the 16-SKU sample across Fashion, Electronics, Beauty, and Footwear with store health tiers', () => {
    const sample = getSampleMallInventoryData();
    const result = runInventoryAnalysis(sample);

    expect(result.products).toHaveLength(16);
    expect(result.departmentBreakdown.map((d) => d.name).sort()).toEqual([
      'Beauty',
      'Electronics',
      'Fashion',
      'Footwear',
    ]);
    expect(result.criticalCount).toBe(3); // Fashion, Electronics, Beauty each have 1 critical SKU
    expect(result.departmentBreakdown.find((d) => d.name === 'Footwear')?.healthTier).toBe('warning');
    expect(result.urgentActions).toHaveLength(3);

    expect(getStoreTheme('ALL').greeting).toBe('Hello, Mall Manager 👋');
    expect(getStoreTheme('Fashion').emoji).toBe('👗');
    expect(getStoreTheme('Electronics').emoji).toBe('📱');
    expect(getStoreTheme('Beauty').emoji).toBe('💄');
    expect(getStoreTheme('Footwear').emoji).toBe('👟');
  });
});

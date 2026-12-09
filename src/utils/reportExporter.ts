import type { AnalyzedProduct, InventoryAnalysisResult } from '../types/data';
import { formatCurrency } from './intelligenceEngine';
import { escapeCsvCell, formatExcelTextDate } from './sanitize';

/**
 * Triggers a client-side download of the 3D Mall Inventory & Stockout Prediction report.
 * Every YYYY-MM-DD date cell is wrapped as ="YYYY-MM-DD" so Excel never shows #####.
 */
export function exportInsightsCsvReport(
  analysis: InventoryAnalysisResult,
  datasetLabel: string
): void {
  const lines: string[] = [];

  lines.push(['DataPulse AI — 3D Mall Stock Intelligence Report (INR)'].map(escapeCsvCell).join(','));
  lines.push(['Dataset', datasetLabel].map(escapeCsvCell).join(','));
  lines.push(['Reference Date', formatExcelTextDate(analysis.referenceDate)].join(','));
  lines.push('');

  lines.push(['EXECUTIVE INVENTORY SUMMARY', 'Value'].map(escapeCsvCell).join(','));
  lines.push(['Total Stock Retail Value (INR)', formatCurrency(analysis.totalStockValueInr)].map(escapeCsvCell).join(','));
  lines.push(['Projected 14-Day Net Profit (INR)', formatCurrency(analysis.totalProjectedProfit14dInr)].map(escapeCsvCell).join(','));
  lines.push(['Projected 14-Day COGS (INR)', formatCurrency(analysis.totalCogs14dInr)].map(escapeCsvCell).join(','));
  lines.push(['Dead-Stock / Capital Locked (INR)', formatCurrency(analysis.totalDeadStockCapitalInr)].map(escapeCsvCell).join(','));
  lines.push(['14-Day Reorder Budget at Cost (INR)', formatCurrency(analysis.totalReorderBudgetInr)].map(escapeCsvCell).join(','));
  lines.push(['Critical Stock (<3 Days)', analysis.criticalCount].map(escapeCsvCell).join(','));
  lines.push(['Low Stock (<7 Days)', analysis.lowStockCount].map(escapeCsvCell).join(','));
  lines.push('');

  lines.push(
    ['7-DAY PROJECTED DEPLETION', 'Current Stock Trajectory (INR)', '14-Day Buffered Trajectory (INR)', 'Stockout Events']
      .map(escapeCsvCell)
      .join(',')
  );
  for (const pt of analysis.depletionSeries) {
    lines.push([
      formatExcelTextDate(pt.date),
      escapeCsvCell(pt.projectedStockValueInr),
      escapeCsvCell(pt.bufferedTargetValueInr),
      escapeCsvCell(pt.stockoutEventsCount),
    ].join(','));
  }
  lines.push('');

  lines.push(
    [
      'SKU',
      'Product Name',
      'Category',
      'Store Name',
      'Current Stock (Units)',
      'Daily Sales (Units/Day)',
      'Reorder Level',
      'Unit Cost (INR)',
      'Selling Price (INR)',
      'Margin (%)',
      '14-Day Net Profit (INR)',
      'Dead-Stock Risk Capital (INR)',
      'Predicted Stockout Days',
      'Predicted Stockout Date',
      '14-Day Reorder Qty (Units)',
      '14-Day Reorder Cost (INR)',
      'Risk & Velocity Status',
      'Plain-English Action',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const p of analysis.products) {
    lines.push([
      escapeCsvCell(p.sku),
      escapeCsvCell(p.productName),
      escapeCsvCell(p.category),
      escapeCsvCell(p.storeName),
      escapeCsvCell(p.currentStock),
      escapeCsvCell(p.dailySales),
      escapeCsvCell(p.reorderLevel),
      escapeCsvCell(p.unitCost),
      escapeCsvCell(p.unitPrice),
      escapeCsvCell(p.marginPercent),
      escapeCsvCell(p.estimatedProfit14dInr),
      escapeCsvCell(p.deadStockCapitalInr),
      escapeCsvCell(p.daysUntilStockout !== null ? p.daysUntilStockout : 'Slow Moving'),
      p.stockoutDate ? formatExcelTextDate(p.stockoutDate) : escapeCsvCell('No Active Sales'),
      escapeCsvCell(p.reorderQty),
      escapeCsvCell(p.reorderBudgetInr),
      escapeCsvCell(p.riskLabel),
      escapeCsvCell(p.anomalyReason ?? p.stockoutLabel),
    ].join(','));
  }

  const csvContent = lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const safeSlug =
    datasetLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'mall-inventory';
  link.href = url;
  link.download = `datapulse-3d-mall-report-${safeSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a dedicated Purchase Order CSV for a single SKU.
 */
export function exportSingleReorderPo(product: AnalyzedProduct, referenceDate: string): void {
  const poQty = product.reorderQty > 0 ? product.reorderQty : Math.max(10, product.safetyBufferUnits);
  const poTotal = poQty * product.unitCost;
  const poNumber = `PO-${product.sku}-${referenceDate.replace(/-/g, '')}`;

  const lines = [
    ['PURCHASE ORDER', poNumber].map(escapeCsvCell).join(','),
    ['Issue Date', formatExcelTextDate(referenceDate)].join(','),
    ['Mall Category', escapeCsvCell(product.category)].join(','),
    ['Destination Store', escapeCsvCell(product.storeName)].join(','),
    ['SKU', escapeCsvCell(product.sku)].join(','),
    ['Product Name', escapeCsvCell(product.productName)].join(','),
    ['Current Stock', escapeCsvCell(product.currentStock)].join(','),
    ['Target 14-Day Buffer', escapeCsvCell(product.safetyBufferUnits)].join(','),
    ['Order Quantity (Units)', escapeCsvCell(poQty)].join(','),
    ['Unit Cost (INR)', escapeCsvCell(product.unitCost)].join(','),
    ['Total PO Value (INR)', escapeCsvCell(poTotal)].join(','),
    ['Expected Stockout If Delayed', product.stockoutDate ? formatExcelTextDate(product.stockoutDate) : escapeCsvCell('N/A')].join(','),
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${poNumber}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

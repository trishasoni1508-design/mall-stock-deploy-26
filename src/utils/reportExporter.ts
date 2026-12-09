import type { AnalysisResult } from '../types/data';
import { formatCurrency } from './intelligenceEngine';
import { escapeCsvCell } from './sanitize';

/**
 * Triggers a client-side download of a structured CSV mall stock insights & alert report,
 * sanitizing all text cells against CSV formula injection.
 */
export function exportInsightsCsvReport(analysis: AnalysisResult, datasetLabel: string): void {
  const lines: string[] = [];

  lines.push(['DataPulse AI — Mall Inventory & Stock Intelligence Report (INR)'].map(escapeCsvCell).join(','));
  lines.push(['Dataset', datasetLabel].map(escapeCsvCell).join(','));
  lines.push(['Generated At', new Date().toISOString()].map(escapeCsvCell).join(','));
  lines.push(
    [
      'Alert Mode',
      analysis.methodUsed === 'zscore'
        ? `Standard Trend Alerts (Sensitivity ${analysis.zThreshold.toFixed(1)})`
        : `Strict Range Alerts (${analysis.iqrMultiplier}x Normal Range)`,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push('');

  // Executive KPIs
  lines.push(['MALL STOCK SUMMARY', 'Value'].map(escapeCsvCell).join(','));
  lines.push(['Total Stock Value (INR)', formatCurrency(analysis.patterns.totalValue)].map(escapeCsvCell).join(','));
  lines.push(['Total Records', analysis.patterns.recordCount].map(escapeCsvCell).join(','));
  lines.push(['Unusual Stock Alerts', analysis.anomalies.length].map(escapeCsvCell).join(','));
  lines.push(['Next 7-Day Stock Forecast', formatCurrency(analysis.forecast.projectedTotal)].map(escapeCsvCell).join(','));
  lines.push(
    [
      'Top Mall Department',
      analysis.patterns.topCategory
        ? `${analysis.patterns.topCategory.name} (${formatCurrency(analysis.patterns.topCategory.total)})`
        : 'N/A',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(
    [
      'Busiest Day of Week',
      analysis.patterns.peakDayOfWeek
        ? `${analysis.patterns.peakDayOfWeek.day} (${formatCurrency(analysis.patterns.peakDayOfWeek.average)} avg)`
        : 'N/A',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(['Trend Summary', analysis.patterns.trendSummary].map(escapeCsvCell).join(','));
  lines.push('');

  // Next 7-Day Stock Forecast
  lines.push(
    ['NEXT 7-DAY FORECAST', 'Projected Stock Value (INR)', 'Expected Min (INR)', 'Expected Max (INR)', 'Recent 7-Day Avg (INR)']
      .map(escapeCsvCell)
      .join(',')
  );
  for (const point of analysis.forecast.points) {
    lines.push(
      [
        point.date,
        point.predicted,
        point.lowerBound,
        point.upperBound,
        point.movingAverage,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  lines.push('');

  // Full Daily Stock Activity Log
  lines.push(
    ['Date', 'Mall Department', 'Stock Value (INR)', 'Status', 'vs. Daily Avg', 'Notes', 'Plain-English Explanation']
      .map(escapeCsvCell)
      .join(',')
  );
  for (const row of analysis.records) {
    const pctLabel = `${row.percentFromAverage >= 0 ? '+' : ''}${row.percentFromAverage.toFixed(0)}%`;
    lines.push(
      [
        row.date,
        row.category,
        row.amount,
        row.isAnomaly ? 'Stock Alert' : 'Normal',
        pctLabel,
        row.notes,
        row.anomalyReason ?? 'Normal daily stock flow within expected range',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  const csvContent = lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const safeSlug = datasetLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'mall-stock';
  link.href = url;
  link.download = `datapulse-mall-stock-report-${safeSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

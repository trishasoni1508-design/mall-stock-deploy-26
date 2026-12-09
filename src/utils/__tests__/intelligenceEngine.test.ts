import { describe, expect, it } from 'vitest';
import type { RawRecord } from '../../types/data';
import {
  analyzePatterns,
  buildDailySeries,
  calculateMean,
  calculateQuartiles,
  calculateStdDev,
  detectAnomalies,
  forecastTimeSeries,
  formatCurrency,
  runIntelligenceAnalysis,
} from '../intelligenceEngine';
import { getSampleBusinessData } from '../sampleData';

function makeRecord(date: string, amount: number, category = 'Groceries & FMCG', idx = 1): RawRecord {
  const [y, m, d] = date.split('-').map(Number);
  return {
    id: `rec-${idx}`,
    date,
    timestamp: Date.UTC(y, m - 1, d),
    category,
    amount,
    notes: 'Daily stock delivery',
    rawRowIndex: idx,
  };
}

describe('intelligenceEngine math, INR formatting & plain-English insights', () => {
  it('formats values in Indian Rupees (₹) using Indian numbering system', () => {
    expect(formatCurrency(145000)).toBe('₹1,45,000');
    expect(formatCurrency(285000)).toBe('₹2,85,000');
    expect(formatCurrency(12000)).toBe('₹12,000');
  });

  it('computes mean, sample standard deviation, and quartiles accurately', () => {
    const values = [10, 20, 30, 40, 50];
    expect(calculateMean(values)).toBe(30);
    expect(calculateStdDev(values)).toBeCloseTo(15.811388, 5);

    const quartiles = calculateQuartiles(values);
    expect(quartiles.q1).toBe(20);
    expect(quartiles.median).toBe(30);
    expect(quartiles.q3).toBe(40);
    expect(quartiles.iqr).toBe(20);
  });

  it('flags spikes with plain-English explanations free of statistical jargon', () => {
    const records: RawRecord[] = [
      makeRecord('2026-11-01', 85000, 'Groceries & FMCG', 1),
      makeRecord('2026-11-02', 87000, 'Groceries & FMCG', 2),
      makeRecord('2026-11-03', 84000, 'Groceries & FMCG', 3),
      makeRecord('2026-11-04', 86000, 'Groceries & FMCG', 4),
      makeRecord('2026-11-05', 85500, 'Groceries & FMCG', 5),
      makeRecord('2026-11-06', 84500, 'Groceries & FMCG', 6),
      makeRecord('2026-11-07', 86500, 'Groceries & FMCG', 7),
      makeRecord('2026-11-08', 285000, 'Electronics & Gadgets', 8),
    ];

    const analyzed = detectAnomalies(records, { method: 'zscore', zThreshold: 2.0 });
    const flagged = analyzed.filter((r) => r.isAnomaly);

    expect(flagged).toHaveLength(1);
    expect(flagged[0].date).toBe('2026-11-08');
    expect(flagged[0].anomalyDirection).toBe('spike');
    expect(flagged[0].anomalyReason).toContain('Unusual Stock Spike');
    expect(flagged[0].anomalyReason).toContain('₹2,85,000');
    expect(flagged[0].anomalyReason).toContain('Electronics & Gadgets');
    expect(flagged[0].anomalyReason).not.toMatch(/z-score|iqr|q3|σ/i);
  });

  it('flags both supply surges and sudden drops using range check without math jargon', () => {
    const records: RawRecord[] = [
      makeRecord('2026-11-01', 100000, 'Fashion & Apparel', 1),
      makeRecord('2026-11-02', 105000, 'Fashion & Apparel', 2),
      makeRecord('2026-11-03', 102000, 'Fashion & Apparel', 3),
      makeRecord('2026-11-04', 104000, 'Fashion & Apparel', 4),
      makeRecord('2026-11-05', 103000, 'Fashion & Apparel', 5),
      makeRecord('2026-11-06', 106000, 'Fashion & Apparel', 6),
      makeRecord('2026-11-07', 240000, 'Fashion & Apparel', 7),
      makeRecord('2026-11-08', 12000, 'Groceries & FMCG', 8),
    ];

    const analyzed = detectAnomalies(records, { method: 'iqr', iqrMultiplier: 1.5 });
    const flagged = analyzed.filter((r) => r.isAnomaly);

    expect(flagged).toHaveLength(2);
    const spike = flagged.find((f) => f.amount === 240000);
    const drop = flagged.find((f) => f.amount === 12000);
    expect(spike?.anomalyDirection).toBe('spike');
    expect(drop?.anomalyDirection).toBe('drop');
    expect(drop?.anomalyReason).toContain('Sudden Stock Drop');
    expect(drop?.anomalyReason).not.toMatch(/z-score|iqr|q1|q3|σ/i);
  });

  it('handles constant-value datasets without NaN or false anomalies', () => {
    const records = [
      makeRecord('2026-11-01', 90000, 'Home & Kitchen', 1),
      makeRecord('2026-11-02', 90000, 'Home & Kitchen', 2),
      makeRecord('2026-11-03', 90000, 'Home & Kitchen', 3),
      makeRecord('2026-11-04', 90000, 'Home & Kitchen', 4),
    ];

    const analyzed = detectAnomalies(records, { method: 'zscore', zThreshold: 2.0 });
    expect(analyzed.every((r) => !r.isAnomaly)).toBe(true);
    expect(analyzed.every((r) => Number.isFinite(r.zScore) && r.zScore === 0)).toBe(true);
  });

  it('forecasts 7 future days with exact linear trend and widening confidence intervals', () => {
    const records: RawRecord[] = Array.from({ length: 10 }, (_, i) =>
      makeRecord(`2026-11-${String(i + 1).padStart(2, '0')}`, 1000 + 500 * i, 'Groceries & FMCG', i + 1)
    );
    const analyzed = detectAnomalies(records);
    const daily = buildDailySeries(analyzed);
    const forecast = forecastTimeSeries(daily, 7);

    expect(forecast.points).toHaveLength(7);
    expect(forecast.slopePerDay).toBeCloseTo(500, 2);
    expect(forecast.rSquared).toBeCloseTo(1, 3);
    expect(forecast.points[0].date).toBe('2026-11-11');
    expect(forecast.points[0].predicted).toBeCloseTo(6000, 1);
    expect(forecast.points[6].date).toBe('2026-11-17');
    expect(forecast.points[6].predicted).toBeCloseTo(9000, 1);
    expect(forecast.projectedTotal).toBeCloseTo(52500, 1);
  });

  it('identifies top mall department, busiest day of week, and growth trend', () => {
    const records: RawRecord[] = [
      makeRecord('2026-11-02', 80000, 'Groceries & FMCG', 1), // Mon
      makeRecord('2026-11-03', 82000, 'Groceries & FMCG', 2), // Tue
      makeRecord('2026-11-06', 180000, 'Electronics & Gadgets', 3), // Fri
      makeRecord('2026-11-09', 95000, 'Groceries & FMCG', 4), // Mon
      makeRecord('2026-11-13', 210000, 'Electronics & Gadgets', 5), // Fri
    ];
    const analyzed = detectAnomalies(records);
    const daily = buildDailySeries(analyzed);
    const patterns = analyzePatterns(analyzed, daily);

    expect(patterns.topCategory?.name).toBe('Electronics & Gadgets');
    expect(patterns.topCategory?.total).toBe(390000);
    expect(patterns.peakDayOfWeek?.day).toBe('Friday');
    expect(patterns.trendDirection).toBe('up');
    expect(patterns.trendPercent).toBeGreaterThan(0);
  });

  it('detects the 3 mall anomalies (₹2,85,000, ₹12,000, ₹2,40,000) in the 30-day sample dataset', () => {
    const sample = getSampleBusinessData();
    expect(sample).toHaveLength(30);

    const departments = new Set(sample.map((s) => s.category));
    expect(departments).toEqual(
      new Set([
        'Groceries & FMCG',
        'Fashion & Apparel',
        'Electronics & Gadgets',
        'Home & Kitchen',
        'Beauty & Personal Care',
      ])
    );

    const zResult = runIntelligenceAnalysis(sample, { method: 'zscore', zThreshold: 2.0 });
    expect(zResult.anomalies).toHaveLength(3);
    expect(zResult.anomalies.map((a) => a.amount)).toEqual([285000, 12000, 240000]);
    expect(zResult.forecast.points).toHaveLength(7);

    const iqrResult = runIntelligenceAnalysis(sample, { method: 'iqr', iqrMultiplier: 1.5 });
    expect(iqrResult.anomalies).toHaveLength(3);
  });
});

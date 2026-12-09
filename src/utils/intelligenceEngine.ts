import type {
  AnalysisResult,
  AnalyzedRecord,
  AnomalyMethod,
  CategoryStat,
  DailyPoint,
  ForecastPoint,
  ForecastResult,
  PatternInsights,
  RawRecord,
} from '../types/data';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MS_PER_DAY = 86_400_000;

/**
 * Formats currency values in Indian Rupees (₹) using Indian numbering system (en-IN).
 */
export function formatCurrency(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}₹${abs.toLocaleString('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function calculateMean(values: number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (const v of values) {
    sum += v;
  }
  return sum / values.length;
}

/**
 * Computes sample standard deviation (Bessel-corrected for n > 1).
 */
export function calculateStdDev(values: number[], providedMean?: number): number {
  if (values.length <= 1) return 0;
  const mean = providedMean ?? calculateMean(values);
  let sumSq = 0;
  for (const v of values) {
    const diff = v - mean;
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq / (values.length - 1));
}

/**
 * Computes a quantile using linear interpolation on a pre-sorted ascending array.
 */
export function calculatePercentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  if (sortedAsc.length === 1) return sortedAsc[0];

  const clampedP = Math.max(0, Math.min(1, p));
  const index = (sortedAsc.length - 1) * clampedP;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sortedAsc[lower];

  const weight = index - lower;
  return sortedAsc[lower] * (1 - weight) + sortedAsc[upper] * weight;
}

export function calculateQuartiles(values: number[]): {
  q1: number;
  median: number;
  q3: number;
  iqr: number;
} {
  if (values.length === 0) {
    return { q1: 0, median: 0, q3: 0, iqr: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = calculatePercentile(sorted, 0.25);
  const median = calculatePercentile(sorted, 0.5);
  const q3 = calculatePercentile(sorted, 0.75);
  return {
    q1,
    median,
    q3,
    iqr: q3 - q1,
  };
}

export interface AnomalyDetectionOptions {
  method?: AnomalyMethod;
  zThreshold?: number;
  iqrMultiplier?: number;
}

function buildPlainEnglishAlertReason(
  record: RawRecord,
  direction: 'spike' | 'drop',
  mean: number
): string {
  const formattedAmount = formatCurrency(record.amount);
  const formattedAvg = formatCurrency(Math.round(mean));
  const contextNote = record.notes ? ` (${record.notes})` : '';

  if (direction === 'spike') {
    if (mean > 0 && record.amount >= mean * 1.4) {
      const ratio = (record.amount / mean).toFixed(1);
      return `Unusual Stock Spike: ${formattedAmount} worth of ${record.category} arrived, which is ${ratio}x higher than the usual daily average of ${formattedAvg}${contextNote}.`;
    }
    const diff = formatCurrency(Math.round(record.amount - mean));
    return `Unusual Stock Spike: ${formattedAmount} in ${record.category} is ${diff} higher than the usual daily average of ${formattedAvg}${contextNote}.`;
  }

  if (mean > 0 && record.amount < mean) {
    const dropPct = Math.round(((mean - record.amount) / mean) * 100);
    return `Sudden Stock Drop: Only ${formattedAmount} recorded in ${record.category} — ${dropPct}% lower than the usual daily average of ${formattedAvg}${contextNote}.`;
  }

  const diff = formatCurrency(Math.round(Math.abs(mean - record.amount)));
  return `Sudden Stock Drop: ${formattedAmount} in ${record.category} fell ${diff} below the usual daily average of ${formattedAvg}${contextNote}.`;
}

/**
 * Flags statistical spikes and drops using either Z-Score or IQR fences,
 * attaching a plain-English retail explanation (free of math jargon) for every flagged row.
 */
export function detectAnomalies(
  records: RawRecord[],
  options: AnomalyDetectionOptions = {}
): AnalyzedRecord[] {
  const method = options.method ?? 'zscore';
  const zThreshold = options.zThreshold ?? 2.0;
  const iqrMultiplier = options.iqrMultiplier ?? 1.5;

  if (records.length === 0) return [];

  const amounts = records.map((r) => r.amount);
  const mean = calculateMean(amounts);
  const stdDev = calculateStdDev(amounts, mean);
  const { q1, q3, iqr } = calculateQuartiles(amounts);
  const lowerFence = q1 - iqrMultiplier * iqr;
  const upperFence = q3 + iqrMultiplier * iqr;

  const canEvaluateZ = records.length >= 3 && stdDev > 1e-9;
  const canEvaluateIqr = records.length >= 4 && iqr > 1e-9;

  return records.map((record) => {
    const zScore = canEvaluateZ ? (record.amount - mean) / stdDev : 0;
    const percentFromAverage =
      Math.abs(mean) > 1e-6 ? ((record.amount - mean) / Math.abs(mean)) * 100 : 0;

    let isAnomaly = false;
    let anomalyDirection: 'spike' | 'drop' | null = null;
    let anomalyReason: string | null = null;

    if (method === 'zscore') {
      if (canEvaluateZ && Math.abs(zScore) >= zThreshold) {
        isAnomaly = true;
        anomalyDirection = zScore >= 0 ? 'spike' : 'drop';
        anomalyReason = buildPlainEnglishAlertReason(record, anomalyDirection, mean);
      }
    } else if (canEvaluateIqr) {
      if (record.amount > upperFence) {
        isAnomaly = true;
        anomalyDirection = 'spike';
        anomalyReason = buildPlainEnglishAlertReason(record, 'spike', mean);
      } else if (record.amount < lowerFence) {
        isAnomaly = true;
        anomalyDirection = 'drop';
        anomalyReason = buildPlainEnglishAlertReason(record, 'drop', mean);
      }
    }

    return {
      ...record,
      isAnomaly,
      zScore: Number(zScore.toFixed(3)),
      percentFromAverage: Number(percentFromAverage.toFixed(1)),
      iqrBounds: {
        q1,
        q3,
        iqr,
        lowerFence,
        upperFence,
      },
      anomalyDirection,
      anomalyReason,
    };
  });
}

/**
 * Aggregates analyzed records by calendar date (YYYY-MM-DD) in chronological order.
 */
export function buildDailySeries(records: AnalyzedRecord[]): DailyPoint[] {
  if (records.length === 0) return [];

  const grouped = new Map<string, DailyPoint>();

  for (const rec of records) {
    const existing = grouped.get(rec.date);
    if (!existing) {
      grouped.set(rec.date, {
        date: rec.date,
        total: rec.amount,
        count: 1,
        hasAnomaly: rec.isAnomaly,
        anomalyCount: rec.isAnomaly ? 1 : 0,
        anomalyReasons: rec.isAnomaly && rec.anomalyReason ? [rec.anomalyReason] : [],
      });
    } else {
      existing.total += rec.amount;
      existing.count += 1;
      if (rec.isAnomaly) {
        existing.hasAnomaly = true;
        existing.anomalyCount += 1;
        if (rec.anomalyReason) {
          existing.anomalyReasons.push(rec.anomalyReason);
        }
      }
    }
  }

  return Array.from(grouped.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Extracts department leaders, busiest day of week, and period-over-period stock flow trends.
 */
export function analyzePatterns(
  records: AnalyzedRecord[],
  dailySeries: DailyPoint[]
): PatternInsights {
  if (records.length === 0) {
    return {
      totalValue: 0,
      averageValue: 0,
      medianValue: 0,
      stdDev: 0,
      recordCount: 0,
      dateRange: { start: '', end: '' },
      topCategory: null,
      categoryBreakdown: [],
      peakDayOfWeek: null,
      dayOfWeekBreakdown: [],
      trendDirection: 'flat',
      trendPercent: 0,
      trendSummary: 'Not enough daily records yet to spot a clear trend.',
    };
  }

  const amounts = records.map((r) => r.amount);
  const totalValue = amounts.reduce((sum, v) => sum + v, 0);
  const averageValue = totalValue / records.length;
  const stdDev = calculateStdDev(amounts, averageValue);
  const { median } = calculateQuartiles(amounts);

  // Department aggregation
  const catMap = new Map<string, { total: number; absTotal: number; count: number }>();
  for (const r of records) {
    const entry = catMap.get(r.category) ?? { total: 0, absTotal: 0, count: 0 };
    entry.total += r.amount;
    entry.absTotal += Math.abs(r.amount);
    entry.count += 1;
    catMap.set(r.category, entry);
  }

  const totalAbsMagnitude = Array.from(catMap.values()).reduce((s, c) => s + c.absTotal, 0) || 1;
  const categoryBreakdown: CategoryStat[] = Array.from(catMap.entries())
    .map(([name, stats]) => ({
      name,
      total: stats.total,
      absTotal: stats.absTotal,
      count: stats.count,
      average: stats.total / stats.count,
      sharePercent: (stats.absTotal / totalAbsMagnitude) * 100,
    }))
    .sort((a, b) => b.absTotal - a.absTotal);

  const topCategory = categoryBreakdown[0] ?? null;

  // Day-of-week aggregation based on daily totals
  const dowStats = Array.from({ length: 7 }, (_, i) => ({
    day: DAY_NAMES[i],
    shortDay: SHORT_DAY_NAMES[i],
    total: 0,
    count: 0,
    average: 0,
  }));

  for (const dayPoint of dailySeries) {
    const [year, month, day] = dayPoint.date.split('-').map(Number);
    const dow = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    dowStats[dow].total += dayPoint.total;
    dowStats[dow].count += 1;
  }

  for (const stat of dowStats) {
    stat.average = stat.count > 0 ? stat.total / stat.count : 0;
  }

  const activeDays = dowStats.filter((d) => d.count > 0);
  const peakDayOfWeek =
    activeDays.length > 0
      ? [...activeDays].sort((a, b) => b.average - a.average)[0]
      : null;

  // Trend analysis: compare first half vs second half of the chronological daily series
  let trendDirection: 'up' | 'down' | 'flat' = 'flat';
  let trendPercent = 0;
  let trendSummary = 'Steady daily stock flow across the observed timeframe.';

  if (dailySeries.length >= 4) {
    const midpoint = Math.floor(dailySeries.length / 2);
    const firstHalfAvg = calculateMean(dailySeries.slice(0, midpoint).map((d) => d.total));
    const secondHalfAvg = calculateMean(dailySeries.slice(midpoint).map((d) => d.total));

    if (Math.abs(firstHalfAvg) > 1e-6) {
      trendPercent = ((secondHalfAvg - firstHalfAvg) / Math.abs(firstHalfAvg)) * 100;
    } else if (Math.abs(secondHalfAvg) > 1e-6) {
      trendPercent = secondHalfAvg > 0 ? 100 : -100;
    }

    if (trendPercent >= 2) {
      trendDirection = 'up';
      trendSummary = `Stock flow grew by +${trendPercent.toFixed(1)}% in the second half (${formatCurrency(Math.round(secondHalfAvg))}/day) compared to the first half (${formatCurrency(Math.round(firstHalfAvg))}/day).`;
    } else if (trendPercent <= -2) {
      trendDirection = 'down';
      trendSummary = `Stock flow slowed by ${trendPercent.toFixed(1)}% in the second half (${formatCurrency(Math.round(secondHalfAvg))}/day) compared to the first half (${formatCurrency(Math.round(firstHalfAvg))}/day).`;
    } else {
      trendDirection = 'flat';
      trendSummary = `Steady stock flow (${trendPercent >= 0 ? '+' : ''}${trendPercent.toFixed(1)}%) between the opening and recent halves.`;
    }
  } else if (dailySeries.length >= 2) {
    const first = dailySeries[0].total;
    const last = dailySeries[dailySeries.length - 1].total;
    if (Math.abs(first) > 1e-6) {
      trendPercent = ((last - first) / Math.abs(first)) * 100;
      trendDirection = trendPercent >= 2 ? 'up' : trendPercent <= -2 ? 'down' : 'flat';
      trendSummary = `Overall change of ${trendPercent >= 0 ? '+' : ''}${trendPercent.toFixed(1)}% from start to end.`;
    }
  }

  return {
    totalValue,
    averageValue,
    medianValue: median,
    stdDev,
    recordCount: records.length,
    dateRange: {
      start: dailySeries[0]?.date ?? records[0].date,
      end: dailySeries[dailySeries.length - 1]?.date ?? records[records.length - 1].date,
    },
    topCategory,
    categoryBreakdown,
    peakDayOfWeek,
    dayOfWeekBreakdown: dowStats,
    trendDirection,
    trendPercent,
    trendSummary,
  };
}

function addDaysToIsoDate(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d) + daysToAdd * MS_PER_DAY;
  const next = new Date(utc);
  const yy = next.getUTCFullYear();
  const mm = String(next.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(next.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Forecasts the next `horizonDays` (default 7) using linear trend projection
 * paired with a trailing 7-day average baseline and expected confidence range.
 */
export function forecastTimeSeries(
  dailySeries: DailyPoint[],
  horizonDays = 7
): ForecastResult {
  if (dailySeries.length === 0 || horizonDays <= 0) {
    return {
      points: [],
      projectedTotal: 0,
      projectedDailyAverage: 0,
      slopePerDay: 0,
      intercept: 0,
      rSquared: 0,
      confidenceLevelLabel: 'Expected Range',
      methodSummary: 'No historical daily records available for forecasting.',
    };
  }

  const n = dailySeries.length;
  const yValues = dailySeries.map((d) => d.total);
  const lastDate = dailySeries[n - 1].date;

  // Trailing moving average over up to 7 recent days
  const windowSize = Math.min(7, n);
  const movingAverage = calculateMean(yValues.slice(n - windowSize));

  if (n === 1) {
    const base = yValues[0];
    const margin = Math.max(Math.abs(base) * 0.15, 100);
    const points: ForecastPoint[] = Array.from({ length: horizonDays }, (_, idx) => ({
      date: addDaysToIsoDate(lastDate, idx + 1),
      predicted: Number(base.toFixed(2)),
      lowerBound: Number((base - margin).toFixed(2)),
      upperBound: Number((base + margin).toFixed(2)),
      movingAverage: Number(base.toFixed(2)),
    }));
    return {
      points,
      projectedTotal: Number((base * horizonDays).toFixed(2)),
      projectedDailyAverage: Number(base.toFixed(2)),
      slopePerDay: 0,
      intercept: base,
      rSquared: 0,
      confidenceLevelLabel: 'Estimated ±15% Range',
      methodSummary: 'Single-day stock baseline carried forward across the next 7 days.',
    };
  }

  // OLS Linear Regression: y = intercept + slope * x, where x = 0..n-1
  const xMean = (n - 1) / 2;
  const yMean = calculateMean(yValues);

  let sxx = 0;
  let sxy = 0;
  let syy = 0;

  for (let i = 0; i < n; i += 1) {
    const dx = i - xMean;
    const dy = yValues[i] - yMean;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = yMean - slope * xMean;

  let sse = 0;
  for (let i = 0; i < n; i += 1) {
    const fitted = intercept + slope * i;
    const residual = yValues[i] - fitted;
    sse += residual * residual;
  }

  const rSquared = syy > 1e-9 ? Math.max(0, Math.min(1, 1 - sse / syy)) : 1;
  const dof = Math.max(1, n - 2);
  const residualStdError = Math.sqrt(sse / dof);

  // 95% prediction interval multiplier
  const zCrit = 1.96;

  const points: ForecastPoint[] = [];
  for (let h = 1; h <= horizonDays; h += 1) {
    const xFuture = n - 1 + h;
    const predicted = intercept + slope * xFuture;
    const leverage = 1 + 1 / n + (sxx > 0 ? Math.pow(xFuture - xMean, 2) / sxx : 0);
    const margin = zCrit * residualStdError * Math.sqrt(leverage);

    points.push({
      date: addDaysToIsoDate(lastDate, h),
      predicted: Number(predicted.toFixed(2)),
      lowerBound: Number((predicted - margin).toFixed(2)),
      upperBound: Number((predicted + margin).toFixed(2)),
      movingAverage: Number(movingAverage.toFixed(2)),
    });
  }

  const projectedTotal = points.reduce((sum, p) => sum + p.predicted, 0);
  const projectedDailyAverage = projectedTotal / horizonDays;
  const slopeSign = slope >= 0 ? '+' : '';
  const trendWord = slope >= 0 ? 'daily growth' : 'daily decline';

  return {
    points,
    projectedTotal: Number(projectedTotal.toFixed(2)),
    projectedDailyAverage: Number(projectedDailyAverage.toFixed(2)),
    slopePerDay: Number(slope.toFixed(2)),
    intercept: Number(intercept.toFixed(2)),
    rSquared: Number(rSquared.toFixed(3)),
    confidenceLevelLabel: 'Expected Range',
    methodSummary: `Based on your ${n}-day mall trend (${slopeSign}${formatCurrency(Math.round(slope))}/day ${trendWord}) and recent ${windowSize}-day average (${formatCurrency(Math.round(movingAverage))}/day).`,
  };
}

/**
 * Runs the complete mall inventory intelligence pipeline: alert detection,
 * daily aggregation, department/day patterns, and 7-day stock forecasting.
 */
export function runIntelligenceAnalysis(
  rawRecords: RawRecord[],
  options: AnomalyDetectionOptions = {}
): AnalysisResult {
  const methodUsed = options.method ?? 'zscore';
  const zThreshold = options.zThreshold ?? 2.0;
  const iqrMultiplier = options.iqrMultiplier ?? 1.5;

  const sorted = [...rawRecords].sort(
    (a, b) => a.timestamp - b.timestamp || a.rawRowIndex - b.rawRowIndex
  );

  const records = detectAnomalies(sorted, {
    method: methodUsed,
    zThreshold,
    iqrMultiplier,
  });

  const dailySeries = buildDailySeries(records);
  const anomalies = records.filter((r) => r.isAnomaly);
  const patterns = analyzePatterns(records, dailySeries);
  const forecast = forecastTimeSeries(dailySeries, 7);

  return {
    records,
    dailySeries,
    anomalies,
    patterns,
    forecast,
    methodUsed,
    zThreshold,
    iqrMultiplier,
  };
}

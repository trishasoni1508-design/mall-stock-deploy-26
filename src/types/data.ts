export type AnomalyMethod = 'zscore' | 'iqr';

export interface RawRecord {
  id: string;
  date: string; // Normalized YYYY-MM-DD
  timestamp: number;
  category: string;
  amount: number;
  notes: string;
  rawRowIndex: number;
}

export interface AnalyzedRecord extends RawRecord {
  isAnomaly: boolean;
  zScore: number;
  percentFromAverage: number;
  iqrBounds: {
    q1: number;
    q3: number;
    iqr: number;
    lowerFence: number;
    upperFence: number;
  };
  anomalyDirection: 'spike' | 'drop' | null;
  anomalyReason: string | null;
}

export interface DailyPoint {
  date: string;
  total: number;
  count: number;
  hasAnomaly: boolean;
  anomalyCount: number;
  anomalyReasons: string[];
}

export interface CategoryStat {
  name: string;
  total: number;
  absTotal: number;
  count: number;
  average: number;
  sharePercent: number;
}

export interface DayOfWeekStat {
  day: string;
  shortDay: string;
  total: number;
  average: number;
  count: number;
}

export interface PatternInsights {
  totalValue: number;
  averageValue: number;
  medianValue: number;
  stdDev: number;
  recordCount: number;
  dateRange: {
    start: string;
    end: string;
  };
  topCategory: CategoryStat | null;
  categoryBreakdown: CategoryStat[];
  peakDayOfWeek: DayOfWeekStat | null;
  dayOfWeekBreakdown: DayOfWeekStat[];
  trendDirection: 'up' | 'down' | 'flat';
  trendPercent: number;
  trendSummary: string;
}

export interface ForecastPoint {
  date: string;
  predicted: number;
  lowerBound: number;
  upperBound: number;
  movingAverage: number;
}

export interface ForecastResult {
  points: ForecastPoint[];
  projectedTotal: number;
  projectedDailyAverage: number;
  slopePerDay: number;
  intercept: number;
  rSquared: number;
  confidenceLevelLabel: string;
  methodSummary: string;
}

export interface AnalysisResult {
  records: AnalyzedRecord[];
  dailySeries: DailyPoint[];
  anomalies: AnalyzedRecord[];
  patterns: PatternInsights;
  forecast: ForecastResult;
  methodUsed: AnomalyMethod;
  zThreshold: number;
  iqrMultiplier: number;
}

export interface CsvParseSummary {
  records: RawRecord[];
  warnings: string[];
  detectedColumns: {
    dateColumn: string;
    categoryColumn: string | null;
    amountColumn: string;
    notesColumn: string | null;
  };
  skippedRows: number;
}

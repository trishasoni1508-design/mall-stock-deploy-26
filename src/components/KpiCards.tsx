import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  IndianRupee,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { AnalysisResult } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';

interface KpiCardsProps {
  analysis: AnalysisResult;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ analysis }) => {
  const { patterns, anomalies, forecast, methodUsed, zThreshold, iqrMultiplier } = analysis;
  const spikeCount = anomalies.filter((a) => a.anomalyDirection === 'spike').length;
  const dropCount = anomalies.filter((a) => a.anomalyDirection === 'drop').length;

  const trendIsPositive = patterns.trendDirection === 'up';
  const trendIsNegative = patterns.trendDirection === 'down';

  const sensitivityLabel =
    methodUsed === 'zscore'
      ? zThreshold <= 1.8
        ? 'High sensitivity'
        : zThreshold >= 2.5
        ? 'Strict sensitivity'
        : 'Balanced check'
      : iqrMultiplier >= 2.0
      ? 'Strict range check'
      : 'Balanced range check';

  return (
    <section aria-label="Mall Stock Key Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* KPI 1: Total Stock Value (₹) */}
      <article className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Total Stock Value (₹)
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
            <IndianRupee className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-white">
          {formatCurrency(Math.round(patterns.totalValue))}
        </p>
        <p className="mt-1.5 text-xs text-slate-400">
          Daily avg <span className="font-medium text-slate-200">{formatCurrency(Math.round(patterns.averageValue))}</span> ·{' '}
          {patterns.dateRange.start} to {patterns.dateRange.end}
        </p>
      </article>

      {/* KPI 2: Unusual Stock Alerts */}
      <article
        className={`rounded-2xl border p-5 shadow-sm ${
          anomalies.length > 0
            ? 'border-rose-500/40 bg-rose-950/20'
            : 'border-slate-800 bg-slate-900/75'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
            Unusual Stock Alerts
          </span>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              anomalies.length > 0
                ? 'bg-rose-500/20 text-rose-300'
                : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <p className="text-2xl font-bold tracking-tight text-white">
            {anomalies.length} Alert{anomalies.length === 1 ? '' : 's'}
          </p>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              anomalies.length > 0
                ? 'bg-rose-500/20 text-rose-200'
                : 'bg-emerald-500/20 text-emerald-200'
            }`}
          >
            {patterns.recordCount > 0
              ? `${((anomalies.length / patterns.recordCount) * 100).toFixed(0)}% of days`
              : '0%'}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-300">
          {anomalies.length > 0 ? (
            <>
              {spikeCount} supply surge{spikeCount === 1 ? '' : 's'}, {dropCount} shortage drop{dropCount === 1 ? '' : 's'} ·{' '}
            </>
          ) : (
            'All stock levels normal · '
          )}
          {sensitivityLabel}
        </p>
      </article>

      {/* KPI 3: Next 7-Day Stock Forecast */}
      <article className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Next 7-Day Stock Forecast
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-white">
          {formatCurrency(Math.round(forecast.projectedTotal))}
        </p>
        <p className="mt-1.5 text-xs text-slate-400">
          Expected <span className="font-medium text-amber-200">{formatCurrency(Math.round(forecast.projectedDailyAverage))}/day</span> ·{' '}
          <span className="font-medium text-slate-200">
            {forecast.slopePerDay >= 0 ? '+' : ''}
            {formatCurrency(Math.round(forecast.slopePerDay))}/day pace
          </span>
        </p>
      </article>

      {/* KPI 4: Top Mall Department */}
      <article className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Top Mall Department
          </span>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              trendIsNegative
                ? 'bg-rose-500/15 text-rose-300'
                : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {trendIsNegative ? (
              <TrendingDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </div>
        <p className="mt-3 truncate text-xl font-bold tracking-tight text-white">
          {patterns.topCategory ? patterns.topCategory.name : 'All Departments'}
        </p>
        <p className="mt-1.5 text-xs text-slate-400">
          Busiest day:{' '}
          <span className="font-medium text-cyan-300">
            {patterns.peakDayOfWeek?.day ?? 'N/A'}
          </span>{' '}
          ·{' '}
          <span
            className={`font-semibold ${
              trendIsPositive
                ? 'text-emerald-300'
                : trendIsNegative
                ? 'text-rose-300'
                : 'text-slate-300'
            }`}
          >
            {patterns.trendPercent >= 0 ? '+' : ''}
            {patterns.trendPercent.toFixed(1)}% monthly flow
          </span>
        </p>
      </article>
    </section>
  );
};

import React, { useMemo } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { AlertOctagon, BarChart3, CheckCircle2, Layers } from 'lucide-react';
import type { AnalysisResult } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface PatternInsightsPanelProps {
  analysis: AnalysisResult;
}

export const PatternInsightsPanel: React.FC<PatternInsightsPanelProps> = ({ analysis }) => {
  const { patterns, anomalies } = analysis;

  const dowChartData: ChartData<'bar'> = useMemo(() => {
    const peakDayName = patterns.peakDayOfWeek?.day;
    return {
      labels: patterns.dayOfWeekBreakdown.map((d) => d.shortDay),
      datasets: [
        {
          label: 'Average Daily Stock (₹)',
          data: patterns.dayOfWeekBreakdown.map((d) => Number(d.average.toFixed(2))),
          backgroundColor: patterns.dayOfWeekBreakdown.map((d) =>
            d.day === peakDayName ? '#22d3ee' : 'rgba(100, 116, 139, 0.65)'
          ),
          borderColor: patterns.dayOfWeekBreakdown.map((d) =>
            d.day === peakDayName ? '#67e8f9' : 'rgba(148, 163, 184, 0.4)'
          ),
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    };
  }, [patterns]);

  const dowChartOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.96)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: '#334155',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => ` Daily Avg: ${formatCurrency(Math.round(Number(ctx.parsed.y)))}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#cbd5e1' },
        },
        y: {
          grid: { color: 'rgba(51, 65, 85, 0.4)' },
          ticks: {
            color: '#94a3b8',
            callback: (val) => formatCurrency(Math.round(Number(val))),
          },
        },
      },
    }),
    []
  );

  return (
    <section
      aria-label="Mall Department Insights and Stock Alerts"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Mall Department Breakdown & Busiest Day of Week */}
      <div className="space-y-6 lg:col-span-6">
        <article className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white">Mall Department Breakdown</h2>
            </div>
            <span className="text-xs text-slate-400">
              {patterns.categoryBreakdown.length} department{patterns.categoryBreakdown.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-3">
            {patterns.categoryBreakdown.slice(0, 6).map((cat, idx) => {
              const isLeader = idx === 0;
              return (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-100">{cat.name}</span>
                      {isLeader && (
                        <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                          Top Department
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-white">{formatCurrency(Math.round(cat.total))}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        ({cat.sharePercent.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
                    role="progressbar"
                    aria-label={`${cat.name} share ${cat.sharePercent.toFixed(1)}%`}
                    aria-valuenow={Math.round(cat.sharePercent)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full ${
                        cat.total < 0
                          ? 'bg-rose-500'
                          : isLeader
                          ? 'bg-gradient-to-r from-cyan-400 to-blue-500'
                          : 'bg-slate-500'
                      }`}
                      style={{ width: `${Math.max(4, Math.min(100, cat.sharePercent))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white">Busiest Day of the Week</h2>
            </div>
            {patterns.peakDayOfWeek && (
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-200">
                Busiest: {patterns.peakDayOfWeek.day} ({formatCurrency(Math.round(patterns.peakDayOfWeek.average))} avg)
              </span>
            )}
          </div>
          <p className="mb-3 text-xs text-slate-400">{patterns.trendSummary}</p>
          <div
            className="h-48 w-full"
            role="img"
            aria-label="Bar chart showing average daily stock value by day of the week"
          >
            <Bar data={dowChartData} options={dowChartOptions} />
          </div>
        </article>
      </div>

      {/* Right: Plain-English Stock Alerts */}
      <article className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm lg:col-span-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertOctagon
              className={`h-4 w-4 ${anomalies.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-white">
              Plain-English Stock Alerts
            </h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              anomalies.length > 0
                ? 'bg-rose-500/20 text-rose-200'
                : 'bg-emerald-500/20 text-emerald-200'
            }`}
          >
            {anomalies.length} Flagged
          </span>
        </div>

        {anomalies.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-8 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-emerald-200">
              All mall stock deliveries look normal
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              No sudden supply spikes or shortages were detected under the current sensitivity.
              Switch Sensitivity to High if you want to catch smaller shifts earlier.
            </p>
          </div>
        ) : (
          <div className="space-y-3 overflow-y-auto pr-1" style={{ maxHeight: '460px' }}>
            {anomalies.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-rose-500/35 bg-rose-950/25 p-4 transition hover:border-rose-400/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-rose-500/25 px-2 py-0.5 text-xs font-bold text-rose-200 uppercase">
                      {item.anomalyDirection === 'spike' ? '▲ Stock Surge' : '▼ Shortage Drop'}
                    </span>
                    <span className="text-sm font-semibold text-white">{item.date}</span>
                    <span className="text-xs text-slate-300">· {item.category}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-rose-300">
                      {formatCurrency(item.amount)}
                    </span>
                    <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                      {item.percentFromAverage >= 0 ? '+' : ''}
                      {Math.round(item.percentFromAverage)}% vs avg
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-rose-100/90">
                  {item.anomalyReason}
                </p>
              </div>
            ))}
          </div>
        )}
      </article>
    </section>
  );
};

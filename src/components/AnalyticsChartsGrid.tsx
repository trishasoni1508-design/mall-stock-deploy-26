import React, { useMemo } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type Plugin,
  type ScriptableContext,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import type { DepartmentSummary, InventoryAnalysisResult, StoreTheme } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';
import { TiltCard } from './TiltCard';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const shadow3dPlugin: Plugin = {
  id: 'shadow3dWaveBar',
  beforeDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;
  },
  afterDatasetsDraw(chart) {
    chart.ctx.restore();
  },
};

interface AnalyticsChartsGridProps {
  analysis: InventoryAnalysisResult;
  allDepartments: DepartmentSummary[];
  storeTheme: StoreTheme;
  onOpenShop: (category: string) => void;
}

export const AnalyticsChartsGrid: React.FC<AnalyticsChartsGridProps> = ({
  analysis,
  allDepartments,
  storeTheme,
  onOpenShop,
}) => {
  const { depletionSeries } = analysis;

  // 1. Glowing Gradient Area Wave Chart (7-day stockout depletion forecast)
  const waveData: ChartData<'line'> = useMemo(
    () => ({
      labels: depletionSeries.map((pt) =>
        pt.dayIndex === 0 ? `${pt.date} (Today)` : pt.date
      ),
      datasets: [
        {
          label: '14-Day Safe Buffer Target (₹)',
          data: depletionSeries.map((pt) => pt.bufferedTargetValueInr),
          borderColor: '#34d399',
          borderWidth: 2,
          borderDash: [6, 5],
          pointRadius: 3,
          pointBackgroundColor: '#34d399',
          tension: 0.35,
          fill: false,
        },
        {
          label: 'Projected Stock Wave (₹)',
          data: depletionSeries.map((pt) => pt.projectedStockValueInr),
          borderColor: storeTheme.accentHex,
          borderWidth: 3,
          pointRadius: depletionSeries.map((pt) => (pt.stockoutEventsCount > 0 ? 0 : 4)),
          pointHoverRadius: 6,
          pointBackgroundColor: storeTheme.accentHex,
          pointBorderColor: '#090812',
          pointBorderWidth: 2,
          tension: 0.42,
          fill: true,
          backgroundColor: (ctx: ScriptableContext<'line'>) => {
            const chart = ctx.chart;
            const { ctx: canvasCtx, chartArea } = chart;
            if (!chartArea) return 'rgba(34, 211, 238, 0.18)';
            const grad = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            grad.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
            grad.addColorStop(0.55, 'rgba(139, 92, 246, 0.18)');
            grad.addColorStop(1, 'rgba(9, 8, 18, 0.02)');
            return grad;
          },
        },
        {
          label: 'Stockout Event Day',
          data: depletionSeries.map((pt) =>
            pt.stockoutEventsCount > 0 ? pt.projectedStockValueInr : null
          ),
          borderColor: '#fb7185',
          backgroundColor: '#f43f5e',
          pointBorderColor: '#ffe4e6',
          pointBorderWidth: 3,
          pointRadius: 7,
          pointHoverRadius: 9,
          showLine: false,
        },
      ],
    }),
    [depletionSeries, storeTheme.accentHex]
  );

  const waveOptions: ChartOptions<'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: '#cbd5e1', usePointStyle: true, boxWidth: 10, padding: 14 },
        },
        tooltip: {
          backgroundColor: 'rgba(13, 11, 26, 0.96)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(34, 211, 238, 0.35)',
          borderWidth: 1,
          padding: 12,
          callbacks: {
            label: (ctx) => {
              const val = ctx.parsed.y;
              if (val === null || val === undefined) return '';
              return ` ${ctx.dataset.label}: ${formatCurrency(val)}`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx === undefined) return [];
              const point = depletionSeries[idx];
              if (point && point.stockoutProductNames.length > 0) {
                return [
                  '',
                  `⚠ Exhausts on ${point.date}:`,
                  ...point.stockoutProductNames.map((n) => `  • ${n}`),
                ];
              }
              return [];
            },
          },
        },
      },
      scales: {
        x: {
          grid: { color: 'rgba(148, 163, 184, 0.08)' },
          ticks: { color: '#94a3b8', font: { size: 11 } },
        },
        y: {
          grid: { color: 'rgba(148, 163, 184, 0.12)' },
          ticks: {
            color: '#94a3b8',
            font: { size: 11 },
            callback: (val) => formatCurrency(Number(val)),
          },
        },
      },
    }),
    [depletionSeries]
  );

  // 2. 3D Bar Comparison Chart (Store-wise Reorder Budget ₹)
  const barData: ChartData<'bar'> = useMemo(
    () => ({
      labels: allDepartments.map((d) => `${d.emoji} ${d.name}`),
      datasets: [
        {
          label: '14-Day Reorder Cost (₹)',
          data: allDepartments.map((d) => d.totalReorderBudgetInr),
          backgroundColor: (ctx: ScriptableContext<'bar'>) => {
            const chart = ctx.chart;
            const { ctx: canvasCtx, chartArea } = chart;
            const dept = allDepartments[ctx.dataIndex];
            const isCrit = dept?.healthTier === 'critical';
            if (!chartArea) return isCrit ? '#f43f5e' : '#38bdf8';
            const grad = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            if (isCrit) {
              grad.addColorStop(0, '#fb7185');
              grad.addColorStop(1, '#9f1239');
            } else {
              grad.addColorStop(0, '#22d3ee');
              grad.addColorStop(1, '#4f46e5');
            }
            return grad;
          },
          borderRadius: 10,
          borderSkipped: false,
          barThickness: 28,
        },
      ],
    }),
    [allDepartments]
  );

  const barOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_event, elements) => {
        if (elements.length > 0) {
          const dept = allDepartments[elements[0].index];
          if (dept) onOpenShop(dept.name);
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(13, 11, 26, 0.96)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(34, 211, 238, 0.35)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => ` Reorder Cost: ${formatCurrency(Number(ctx.parsed.y))} (Click to open shop)`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#cbd5e1', font: { size: 10 }, maxRotation: 28 },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.12)' },
          ticks: {
            color: '#94a3b8',
            font: { size: 11 },
            callback: (val) => formatCurrency(Number(val)),
          },
        },
      },
    }),
    [allDepartments, onOpenShop]
  );

  return (
    <section
      aria-label="7-Day Forecast Wave and Store Reorder Budget Charts"
      className="perspective-1200 grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Glowing Gradient Area Wave Chart */}
      <TiltCard maxTiltDeg={4} className="p-6 lg:col-span-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              7-Day Stockout Forecast Wave (₹)
            </h2>
            <p className="text-xs text-slate-400">
              Glowing cyan wave tracks daily stock depletion; crimson dots mark stockout days.
            </p>
          </div>
          <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
            {formatCurrency(analysis.totalDailyBurnInr)}/day burn
          </span>
        </div>

        <div
          className="h-72 w-full"
          role="img"
          aria-label="Glowing gradient area wave chart showing 7-day projected mall inventory value in rupees"
        >
          <Line data={waveData} options={waveOptions} plugins={[shadow3dPlugin]} />
        </div>
      </TiltCard>

      {/* 3D Bar Comparison Chart (Store-wise Reorder Budget) */}
      <TiltCard maxTiltDeg={4} className="p-6 lg:col-span-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              Store-Wise 14-Day Reorder Budget (₹)
            </h2>
            <p className="text-xs text-slate-400">
              Click any store bar to open its Shop Page. Crimson bars indicate urgent stockouts.
            </p>
          </div>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
            Total: {formatCurrency(analysis.totalReorderBudgetInr)}
          </span>
        </div>

        <div
          className="h-72 w-full"
          role="img"
          aria-label="3D-styled bar chart comparing 14-day reorder cost in rupees across all mall stores"
        >
          <Bar data={barData} options={barOptions} plugins={[shadow3dPlugin]} />
        </div>
      </TiltCard>
    </section>
  );
};

import React, { useMemo } from 'react';
import {
  ArcElement,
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
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import type { DepartmentSummary, InventoryAnalysisResult, StoreTheme } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';
import { TiltCard } from './TiltCard';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Lightweight Chart.js plugin to give lines, bars, and donut arcs a 3D depth shadow
const shadow3dPlugin: Plugin = {
  id: 'shadow3d',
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
  filteredAnalysis: InventoryAnalysisResult;
  allDepartments: DepartmentSummary[];
  storeTheme: StoreTheme;
}

export const AnalyticsChartsGrid: React.FC<AnalyticsChartsGridProps> = ({
  filteredAnalysis,
  allDepartments,
  storeTheme,
}) => {
  const { depletionSeries } = filteredAnalysis;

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

  // 2. 3D-Shaded Donut Ring Chart (Profit vs Loss/Dead-Stock & Category Share)
  const activeStockValue = Math.max(
    0,
    filteredAnalysis.totalStockValueInr - filteredAnalysis.totalDeadStockCapitalInr
  );
  const donutData: ChartData<'doughnut'> = useMemo(
    () => ({
      labels: [
        '14-Day Est. Profit (₹)',
        'Active Healthy Stock (₹)',
        'Dead-Stock Capital Risk (₹)',
      ],
      datasets: [
        {
          data: [
            filteredAnalysis.totalProjectedProfit14dInr,
            activeStockValue,
            filteredAnalysis.totalDeadStockCapitalInr,
          ],
          backgroundColor: ['#10b981', '#22d3ee', '#a855f7'],
          borderColor: ['#6ee7b7', '#67e8f9', '#d8b4fe'],
          borderWidth: 2,
          hoverOffset: 10,
        },
      ],
    }),
    [
      filteredAnalysis.totalProjectedProfit14dInr,
      activeStockValue,
      filteredAnalysis.totalDeadStockCapitalInr,
    ]
  );

  const donutOptions: ChartOptions<'doughnut'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#cbd5e1', usePointStyle: true, padding: 14, font: { size: 11 } },
        },
        tooltip: {
          backgroundColor: 'rgba(13, 11, 26, 0.96)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(168, 85, 247, 0.4)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${formatCurrency(Number(ctx.parsed))}`,
          },
        },
      },
    }),
    []
  );

  // 3. 3D Bar Comparison Chart (Store-wise Reorder Budget ₹)
  const barData: ChartData<'bar'> = useMemo(
    () => ({
      labels: allDepartments.map((d) => `${d.emoji} ${d.name}`),
      datasets: [
        {
          label: '14-Day Reorder Budget (₹)',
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
          barThickness: 36,
        },
      ],
    }),
    [allDepartments]
  );

  const barOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(13, 11, 26, 0.96)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(34, 211, 238, 0.35)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => ` Reorder Budget: ${formatCurrency(Number(ctx.parsed.y))}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#cbd5e1', font: { size: 11 } },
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
    []
  );

  return (
    <section
      aria-label="Multi-Type 3D Forecast and Analytics Charts"
      className="perspective-1200 grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Chart 1: Glowing Gradient Area Wave Chart */}
      <TiltCard maxTiltDeg={4} className="p-6 lg:col-span-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              7-Day Stockout &amp; Depletion Forecast Wave ({storeTheme.emoji} {storeTheme.label})
            </h2>
            <p className="text-xs text-slate-400">
              Glowing cyan wave tracks daily stock depletion in ₹; crimson dots pinpoint exact SKU stockout days.
            </p>
          </div>
          <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-200">
            Daily Burn: {formatCurrency(filteredAnalysis.totalDailyBurnInr)}/day
          </span>
        </div>

        <div
          className="h-72 w-full sm:h-80"
          role="img"
          aria-label="Glowing gradient area wave chart showing 7-day projected inventory value in rupees with stockout event markers"
        >
          <Line data={waveData} options={waveOptions} plugins={[shadow3dPlugin]} />
        </div>
      </TiltCard>

      {/* Chart 2: 3D-Shaded Donut Ring Chart */}
      <TiltCard maxTiltDeg={5} className="p-6 lg:col-span-5">
        <div className="mb-3">
          <h2 className="text-base font-bold text-white">
            Profit vs. Dead-Stock Capital Ring
          </h2>
          <p className="text-xs text-slate-400">
            Compares 14-day projected profit against active stock &amp; slow-moving capital risk.
          </p>
        </div>

        <div
          className="relative h-72 w-full"
          role="img"
          aria-label="3D-shaded donut ring chart comparing 14-day estimated profit, active healthy stock, and dead-stock capital risk"
        >
          <Doughnut data={donutData} options={donutOptions} plugins={[shadow3dPlugin]} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-10">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              14d Est. Profit
            </span>
            <span className="text-base font-extrabold text-emerald-300">
              {formatCurrency(filteredAnalysis.totalProjectedProfit14dInr)}
            </span>
          </div>
        </div>
      </TiltCard>

      {/* Chart 3: 3D Bar Comparison Chart (Store-wise Reorder Budget) */}
      <TiltCard maxTiltDeg={5} className="p-6 lg:col-span-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              Store-Wise 14-Day Reorder Budget (₹)
            </h2>
            <p className="text-xs text-slate-400">
              Crimson bars indicate stores with critical (&lt;3 days) stockouts needing immediate capital allocation.
            </p>
          </div>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200">
            Total Mall Budget: {formatCurrency(allDepartments.reduce((s, d) => s + d.totalReorderBudgetInr, 0))}
          </span>
        </div>

        <div
          className="h-72 w-full"
          role="img"
          aria-label="3D-styled bar chart comparing 14-day reorder budget in rupees across mall stores"
        >
          <Bar data={barData} options={barOptions} plugins={[shadow3dPlugin]} />
        </div>
      </TiltCard>
    </section>
  );
};

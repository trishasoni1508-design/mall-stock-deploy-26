import React, { useMemo } from 'react';
import {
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
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { AnalysisResult } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface TimeSeriesForecastChartProps {
  analysis: AnalysisResult;
}

export const TimeSeriesForecastChart: React.FC<TimeSeriesForecastChartProps> = ({ analysis }) => {
  const { dailySeries, forecast } = analysis;

  const chartData: ChartData<'line'> = useMemo(() => {
    const histLabels = dailySeries.map((d) => d.date);
    const forecastLabels = forecast.points.map((p) => p.date);
    const allLabels = [...histLabels, ...forecastLabels];

    const histCount = dailySeries.length;
    const totalLen = allLabels.length;

    const historicalValues: Array<number | null> = dailySeries.map((d) => d.total);
    for (let i = histCount; i < totalLen; i += 1) {
      historicalValues.push(null);
    }

    // Highlight unusual stock alerts cleanly as dedicated red dot markers
    const anomalyScatterValues: Array<number | null> = dailySeries.map((d) =>
      d.hasAnomaly ? d.total : null
    );
    for (let i = histCount; i < totalLen; i += 1) {
      anomalyScatterValues.push(null);
    }

    // Bridge the dashed forecast line from the final recorded day
    const forecastValues: Array<number | null> = Array(totalLen).fill(null);
    const upperBand: Array<number | null> = Array(totalLen).fill(null);
    const lowerBand: Array<number | null> = Array(totalLen).fill(null);

    if (histCount > 0 && forecast.points.length > 0) {
      const lastHistTotal = dailySeries[histCount - 1].total;
      forecastValues[histCount - 1] = lastHistTotal;
      upperBand[histCount - 1] = lastHistTotal;
      lowerBand[histCount - 1] = lastHistTotal;

      forecast.points.forEach((pt, idx) => {
        const targetIndex = histCount + idx;
        forecastValues[targetIndex] = pt.predicted;
        upperBand[targetIndex] = pt.upperBound;
        lowerBand[targetIndex] = pt.lowerBound;
      });
    }

    return {
      labels: allLabels,
      datasets: [
        {
          label: 'Upper Expected Range',
          data: upperBand,
          borderColor: 'rgba(251, 191, 36, 0.28)',
          backgroundColor: 'rgba(251, 191, 36, 0.12)',
          borderWidth: 1,
          borderDash: [3, 3],
          pointRadius: 0,
          fill: '+1',
          tension: 0.2,
        },
        {
          label: 'Lower Expected Range',
          data: lowerBand,
          borderColor: 'rgba(251, 191, 36, 0.28)',
          backgroundColor: 'rgba(251, 191, 36, 0.12)',
          borderWidth: 1,
          borderDash: [3, 3],
          pointRadius: 0,
          fill: false,
          tension: 0.2,
        },
        {
          label: 'Daily Stock Value (₹)',
          data: historicalValues,
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.14)',
          borderWidth: 2.5,
          pointRadius: dailySeries.map((d) => (d.hasAnomaly ? 0 : 3.5)),
          pointHoverRadius: 6,
          pointBackgroundColor: '#22d3ee',
          pointBorderColor: '#0f172a',
          pointBorderWidth: 1.5,
          tension: 0.22,
          fill: false,
        },
        {
          label: 'Unusual Stock Alert',
          data: anomalyScatterValues,
          borderColor: '#ef4444',
          backgroundColor: '#ef4444',
          pointBorderColor: '#fecaca',
          pointBorderWidth: 2.5,
          pointRadius: 7,
          pointHoverRadius: 9,
          showLine: false,
        },
        {
          label: 'Next 7-Day Forecast',
          data: forecastValues,
          borderColor: '#fbbf24',
          backgroundColor: '#fbbf24',
          borderWidth: 2.5,
          borderDash: [7, 5],
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#fbbf24',
          pointBorderColor: '#0f172a',
          pointBorderWidth: 1.5,
          tension: 0.15,
          fill: false,
        },
      ],
    };
  }, [dailySeries, forecast]);

  const options: ChartOptions<'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            color: '#cbd5e1',
            usePointStyle: true,
            boxWidth: 10,
            padding: 16,
            filter: (item) =>
              item.text !== 'Lower Expected Range' && item.text !== 'Upper Expected Range',
          },
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.96)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: '#334155',
          borderWidth: 1,
          padding: 12,
          callbacks: {
            label: (ctx) => {
              const val = ctx.parsed.y;
              if (val === null || val === undefined) return '';
              if (ctx.dataset.label === 'Unusual Stock Alert') {
                return ` Stock Alert: ${formatCurrency(Math.round(val))}`;
              }
              return ` ${ctx.dataset.label}: ${formatCurrency(Math.round(val))}`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx === undefined) return [];
              const dayPoint = dailySeries[idx];
              if (dayPoint?.hasAnomaly && dayPoint.anomalyReasons.length > 0) {
                return ['', ...dayPoint.anomalyReasons.map((r) => `⚠ ${r}`)];
              }
              return [];
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(51, 65, 85, 0.35)',
          },
          ticks: {
            color: '#94a3b8',
            maxRotation: 35,
            autoSkip: true,
            maxTicksLimit: 12,
          },
        },
        y: {
          grid: {
            color: 'rgba(51, 65, 85, 0.45)',
          },
          ticks: {
            color: '#94a3b8',
            callback: (value) => formatCurrency(Math.round(Number(value))),
          },
        },
      },
    }),
    [dailySeries]
  );

  return (
    <section
      aria-label="Daily Mall Stock Flow and 7-Day Forecast Chart"
      className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">
            Daily Mall Stock Flow &amp; Next 7-Day Forecast (₹)
          </h2>
          <p className="text-xs text-slate-400">
            {forecast.methodSummary}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-rose-200">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" aria-hidden="true" />
            Red Dots = Unusual Stock Alerts
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-amber-200">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-400" aria-hidden="true" />
            Dashed Line = 7-Day Forecast (Expected Range)
          </span>
        </div>
      </div>

      <div
        className="h-80 w-full sm:h-96"
        role="img"
        aria-label="Line chart of daily mall stock value in rupees, red dots for unusual supply alerts, and dashed 7-day forecast line with expected range"
      >
        <Line data={chartData} options={options} />
      </div>
    </section>
  );
};

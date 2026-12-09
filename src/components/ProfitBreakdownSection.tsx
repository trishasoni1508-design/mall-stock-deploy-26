import React, { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  Chart as ChartJS,
  Legend,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type Plugin,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { Lightbulb, Sparkles, TrendingUp } from 'lucide-react';
import type { ProfitSliceInsight } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';
import { TiltCard } from './TiltCard';

ChartJS.register(ArcElement, Tooltip, Legend);

const donut3dShadowPlugin: Plugin = {
  id: 'donut3dShadow',
  beforeDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 9;
  },
  afterDatasetsDraw(chart) {
    chart.ctx.restore();
  },
};

interface ProfitBreakdownSectionProps {
  title: string;
  subtitle: string;
  centerLabel: string;
  centerValue: string;
  slices: ProfitSliceInsight[];
  onSliceNavigate?: (sliceId: string) => void;
}

const STATUS_TAG_CLASSES: Record<ProfitSliceInsight['statusTag'], string> = {
  'Strong Driver': 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200',
  'Watch Margin': 'border-amber-400/40 bg-amber-500/20 text-amber-200',
  'Capital Leak': 'border-rose-400/40 bg-rose-500/20 text-rose-200',
  'Cost Base': 'border-sky-400/40 bg-sky-500/20 text-sky-200',
};

export const ProfitBreakdownSection: React.FC<ProfitBreakdownSectionProps> = ({
  title,
  subtitle,
  centerLabel,
  centerValue,
  slices,
  onSliceNavigate,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [slices]);

  const activeSlice = slices[selectedIndex] ?? slices[0];

  const chartData: ChartData<'doughnut'> = useMemo(
    () => ({
      labels: slices.map((s) => `${s.emoji} ${s.label}`),
      datasets: [
        {
          data: slices.map((s) => Math.max(0, s.amountInr)),
          backgroundColor: slices.map((s) => s.colorHex),
          borderColor: slices.map((_, idx) =>
            idx === selectedIndex ? '#ffffff' : 'rgba(9, 8, 18, 0.7)'
          ),
          borderWidth: slices.map((_, idx) => (idx === selectedIndex ? 3 : 2)),
          hoverOffset: 12,
        },
      ],
    }),
    [slices, selectedIndex]
  );

  const chartOptions: ChartOptions<'doughnut'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      onHover: (_event, elements) => {
        if (elements.length > 0) {
          const idx = elements[0].index;
          setSelectedIndex(idx);
        }
      },
      onClick: (_event, elements) => {
        if (elements.length > 0) {
          const idx = elements[0].index;
          setSelectedIndex(idx);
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
          padding: 12,
          callbacks: {
            label: (ctx) => {
              const s = slices[ctx.dataIndex];
              if (!s) return '';
              return ` ${formatCurrency(s.amountInr)} (${s.sharePercent}%)`;
            },
          },
        },
      },
    }),
    [slices]
  );

  if (slices.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="perspective-1200 grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: 3D-Shaded Interactive Donut / Pie Chart */}
      <TiltCard maxTiltDeg={4} className="p-6 lg:col-span-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">{title}</h2>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
          <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
            Hover or click slice
          </span>
        </div>

        <div className="relative mx-auto h-64 w-full max-w-sm">
          <Doughnut
            data={chartData}
            options={chartOptions}
            plugins={[donut3dShadowPlugin]}
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {centerLabel}
            </span>
            <span className="mt-0.5 text-lg font-extrabold text-white">
              {centerValue}
            </span>
          </div>
        </div>

        {/* Accessible Interactive Slice Pills */}
        <div
          className="mt-4 flex flex-wrap gap-1.5"
          role="group"
          aria-label="Inspect profit slice details"
        >
          {slices.map((slice, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={slice.id}
                type="button"
                aria-pressed={isSelected}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => setSelectedIndex(idx)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-white/50 bg-white/15 text-white shadow'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: slice.colorHex }}
                  aria-hidden="true"
                />
                <span>{slice.emoji} {slice.label}</span>
                <span className="text-[11px] text-slate-400">{slice.sharePercent}%</span>
              </button>
            );
          })}
        </div>
      </TiltCard>

      {/* Right: Dynamic Adjacent Profit Intelligence Breakdown Explanation Card */}
      <TiltCard
        maxTiltDeg={4}
        className="flex flex-col justify-between p-6 lg:col-span-6"
        glowColor={activeSlice ? `${activeSlice.colorHex}55` : undefined}
        isActive
      >
        {activeSlice && (
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="badge-3d flex h-11 w-11 items-center justify-center rounded-xl text-2xl"
                  style={{
                    background: `${activeSlice.colorHex}26`,
                    border: `1px solid ${activeSlice.colorHex}66`,
                  }}
                >
                  <span aria-hidden="true">{activeSlice.emoji}</span>
                </span>
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                    Profit Intelligence Breakdown
                  </p>
                  <h3 className="text-lg font-extrabold text-white">
                    {activeSlice.label}
                  </h3>
                </div>
              </div>

              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS_TAG_CLASSES[activeSlice.statusTag]}`}
              >
                {activeSlice.statusTag}
              </span>
            </div>

            {/* Exact Contribution & Net Amount */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-[#090812]/70 p-3.5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase">
                  Contribution Share
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {activeSlice.sharePercent}%
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#090812]/70 p-3.5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase">
                  Net Amount (14d)
                </p>
                <p
                  className="mt-1 text-2xl font-extrabold"
                  style={{ color: activeSlice.colorHex }}
                >
                  {formatCurrency(activeSlice.amountInr)}
                </p>
              </div>
            </div>

            {/* Why performing well / leaking profit */}
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase">
                <TrendingUp className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                Why It&apos;s Performing This Way
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {activeSlice.performanceSummary}
              </p>
            </div>

            {/* Actionable Next Step */}
            <div className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 uppercase">
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
                Actionable Next Step to Maximize Margin
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-emerald-50">
                {activeSlice.actionableStep}
              </p>
            </div>
          </div>
        )}

        {onSliceNavigate && activeSlice && (
          <div className="mt-4 flex justify-end border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => onSliceNavigate(activeSlice.id)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Open {activeSlice.label} Shop Page →
            </button>
          </div>
        )}
      </TiltCard>
    </section>
  );
};

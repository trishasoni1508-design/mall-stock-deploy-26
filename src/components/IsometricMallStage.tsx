import React from 'react';
import { AlertOctagon, ArrowUpRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { DepartmentSummary, InventoryAnalysisResult, StoreTheme } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';
import { TiltCard } from './TiltCard';

interface IsometricMallStageProps {
  allDepartments: DepartmentSummary[];
  analysis: InventoryAnalysisResult;
  storeTheme: StoreTheme;
  onOpenShop: (category: string) => void;
}

export const IsometricMallStage: React.FC<IsometricMallStageProps> = ({
  allDepartments,
  analysis,
  storeTheme,
  onOpenShop,
}) => {
  const maxProfit = Math.max(
    1,
    ...allDepartments.map((d) => Math.max(d.totalProfit14dInr, d.totalStockValueInr * 0.25))
  );

  return (
    <section
      aria-label="3D Isometric Mall Store Visualizer and Urgent Restock Actions"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Centerpiece: 3D Isometric Mall Store Stage */}
      <TiltCard
        maxTiltDeg={4}
        className="p-6 lg:col-span-7"
        glowColor={storeTheme.glowRgba}
        isActive
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">
              3D Isometric Mall Stores ({allDepartments.length} Shops)
            </h2>
            <p className="text-xs text-slate-400">
              Click any glowing 3D store tower to open its dedicated Shop Page with SKU stockout dates &amp; P&amp;L.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              Healthy
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-300 ring-1 ring-rose-400/30">
              <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />
              Critical Risk
            </span>
          </div>
        </div>

        {/* 3D Isometric Stage Floor */}
        <div className="iso-stage mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#070611]/90 p-5">
          <div className="iso-grid-floor grid min-h-[260px] grid-cols-2 gap-x-4 gap-y-8 pt-6 pb-4 sm:grid-cols-4">
            {allDepartments.map((dept) => {
              const isCritical = dept.healthTier === 'critical';
              const isWarning = dept.healthTier === 'warning';

              const metricScore = Math.max(dept.totalProfit14dInr, dept.totalStockValueInr * 0.25);
              const towerHeightPx = Math.round(56 + (metricScore / maxProfit) * 76);

              const frontGradient = isCritical
                ? 'linear-gradient(180deg, #fb7185 0%, #be123c 100%)'
                : isWarning
                ? 'linear-gradient(180deg, #fbbf24 0%, #d97706 100%)'
                : 'linear-gradient(180deg, #34d399 0%, #0891b2 100%)';

              const rightGradient = isCritical
                ? 'linear-gradient(180deg, #f43f5e 0%, #881337 100%)'
                : isWarning
                ? 'linear-gradient(180deg, #f59e0b 0%, #92400e 100%)'
                : 'linear-gradient(180deg, #10b981 0%, #0e7490 100%)';

              const topColor = isCritical
                ? '#fda4af'
                : isWarning
                ? '#fde68a'
                : '#6ee7b7';

              const glowShadow = isCritical
                ? '0 0 24px rgba(244, 63, 94, 0.55)'
                : isWarning
                ? '0 0 20px rgba(245, 158, 11, 0.45)'
                : '0 0 22px rgba(16, 185, 129, 0.45)';

              return (
                <button
                  key={dept.name}
                  type="button"
                  onClick={() => onOpenShop(dept.name)}
                  aria-label={`Open ${dept.name} store page. Health ${dept.healthScore}%. ${dept.criticalCount} critical items.`}
                  className="iso-tower-button group flex cursor-pointer flex-col items-center focus-visible:outline-none"
                >
                  {/* Floating emoji & store label */}
                  <div className="mb-3 w-full rounded-xl border border-white/10 bg-white/5 px-2 py-1.5 text-center text-slate-200 transition group-hover:border-cyan-300/60 group-hover:bg-cyan-500/15 group-hover:text-white">
                    <span className="text-base" aria-hidden="true">
                      {dept.emoji}
                    </span>
                    <p className="truncate text-[11px] font-bold">{dept.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {formatCurrency(dept.totalProfit14dInr)} profit
                    </p>
                  </div>

                  {/* 3D Isometric Prism */}
                  <div className="iso-tower-wrapper flex h-[142px] items-end justify-center pb-2">
                    <div
                      className={`iso-prism ${isCritical ? 'iso-pulse-critical' : ''}`}
                      style={{ height: `${towerHeightPx}px`, boxShadow: glowShadow }}
                    >
                      <div
                        className="iso-face iso-face-top"
                        style={{
                          background: topColor,
                          border: '1px solid rgba(255,255,255,0.45)',
                        }}
                      />
                      <div
                        className="iso-face iso-face-front flex items-end justify-center pb-2"
                        style={{
                          background: frontGradient,
                          border: '1px solid rgba(255,255,255,0.28)',
                        }}
                      >
                        <span className="text-[10px] font-extrabold text-white/95 drop-shadow">
                          {dept.healthScore}%
                        </span>
                      </div>
                      <div
                        className="iso-face iso-face-right"
                        style={{
                          background: rightGradient,
                          border: '1px solid rgba(255,255,255,0.18)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Floor status pill */}
                  <span
                    className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isCritical
                        ? 'bg-rose-500/20 text-rose-200'
                        : isWarning
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-emerald-500/20 text-emerald-200'
                    }`}
                  >
                    {isCritical
                      ? `${dept.criticalCount} Critical`
                      : isWarning
                      ? `${dept.lowStockCount} Low Stock`
                      : 'Optimal'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </TiltCard>

      {/* Right: AI Action Summary */}
      <TiltCard maxTiltDeg={4} className="flex flex-col p-6 lg:col-span-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="badge-3d flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">AI Action Summary</h2>
              <p className="text-[11px] text-slate-400">
                Top 3 urgent mall-wide restock actions
              </p>
            </div>
          </div>

          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
            14-Day Buffer
          </span>
        </div>

        {analysis.urgentActions.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-6 text-center">
            <CheckCircle2 className="h-9 w-9 text-emerald-400" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-bold text-emerald-200">
              All mall stores are well-stocked
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {analysis.urgentActions.map((action, idx) => {
              const isCritical = action.riskStatus === 'critical';
              return (
                <article
                  key={action.productId}
                  className={`rounded-xl border p-3.5 transition ${
                    isCritical
                      ? 'border-rose-500/40 bg-rose-950/35'
                      : 'border-amber-500/35 bg-amber-950/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                          isCritical ? 'bg-rose-500' : 'bg-amber-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <p className="text-xs font-bold text-white sm:text-sm">
                        {action.productName}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isCritical
                          ? 'bg-rose-500/25 text-rose-200'
                          : 'bg-amber-500/25 text-amber-200'
                      }`}
                    >
                      <AlertOctagon className="h-3 w-3" aria-hidden="true" />
                      {action.daysLeft}d left
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {action.plainEnglishSummary}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 font-semibold text-slate-200">
                        Order +{action.reorderQty.toLocaleString('en-IN')} units
                      </span>
                      <span className="rounded-lg border border-cyan-400/25 bg-cyan-500/15 px-2 py-0.5 font-semibold text-cyan-200">
                        {formatCurrency(action.reorderBudgetInr)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenShop(action.category)}
                      className="inline-flex cursor-pointer items-center gap-1 font-bold text-cyan-300 transition hover:text-cyan-200"
                    >
                      View Details
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </TiltCard>
    </section>
  );
};

import React from 'react';
import type { DrilldownFilter, InventoryAnalysisResult } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';
import { TiltCard } from './TiltCard';

interface KpiCardsProps {
  analysis: InventoryAnalysisResult;
  activeDrilldown: DrilldownFilter;
  onSelectDrilldown: (mode: DrilldownFilter) => void;
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  analysis,
  activeDrilldown,
  onSelectDrilldown,
}) => {
  const atRiskCount = analysis.criticalCount + analysis.lowStockCount;

  const cards: Array<{
    key: DrilldownFilter;
    title: string;
    emoji: string;
    mainValue: string;
    subtitle: string;
    badgeText: string;
    glowColor: string;
    accentBorder: string;
    badgeStyle: string;
  }> = [
    {
      key: 'all',
      title: 'Total Stock',
      emoji: '📦',
      mainValue: formatCurrency(analysis.totalStockValueInr),
      subtitle: `${analysis.totalUnitsOnHand.toLocaleString('en-IN')} units · ${analysis.products.length} SKUs`,
      badgeText: 'Full Warehouse',
      glowColor: 'rgba(34, 211, 238, 0.35)',
      accentBorder: 'border-cyan-400/60',
      badgeStyle: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35',
    },
    {
      key: 'stockout',
      title: 'Stockout Risk',
      emoji: '⚠️',
      mainValue: `${atRiskCount} SKU${atRiskCount === 1 ? '' : 's'}`,
      subtitle: `${analysis.criticalCount} Critical (<3d) · ${analysis.lowStockCount} Low (<7d)`,
      badgeText: analysis.criticalCount > 0 ? 'Urgent Dates' : 'Healthy',
      glowColor: 'rgba(244, 63, 94, 0.4)',
      accentBorder: 'border-rose-400/60',
      badgeStyle: 'bg-rose-500/20 text-rose-200 border border-rose-400/40',
    },
    {
      key: 'profit',
      title: 'Profit / Benefit',
      emoji: '📈',
      mainValue: formatCurrency(analysis.totalProjectedProfit14dInr),
      subtitle: `14-day est. margin across ${analysis.fastMoverCount} active SKUs`,
      badgeText: 'Fast Movers',
      glowColor: 'rgba(16, 185, 129, 0.38)',
      accentBorder: 'border-emerald-400/60',
      badgeStyle: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35',
    },
    {
      key: 'deadstock',
      title: 'Loss / Dead-Stock Risk',
      emoji: '📉',
      mainValue: formatCurrency(analysis.totalDeadStockCapitalInr),
      subtitle: `${analysis.overstockCount} slow-moving SKU${analysis.overstockCount === 1 ? '' : 's'} (30d+ cover)`,
      badgeText: 'Locked Capital',
      glowColor: 'rgba(168, 85, 247, 0.38)',
      accentBorder: 'border-violet-400/60',
      badgeStyle: 'bg-violet-500/20 text-violet-200 border border-violet-400/35',
    },
  ];

  return (
    <section
      id="overview"
      aria-label="Interactive 3D Drill-Down KPI Cards"
      className="perspective-1200 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const isActive = activeDrilldown === card.key;
        return (
          <TiltCard
            key={card.key}
            isActive={isActive}
            glowColor={card.glowColor}
            onClick={() => onSelectDrilldown(card.key)}
            ariaLabel={`${card.title}: ${card.mainValue}. Click to drill down.`}
            ariaPressed={isActive}
            className={`p-5 ${isActive ? card.accentBorder : 'hover:border-white/30'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="badge-3d flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lg">
                  <span aria-hidden="true">{card.emoji}</span>
                </span>
                <span className="text-xs font-bold tracking-wider text-slate-300 uppercase">
                  {card.title}
                </span>
              </div>

              <span className={`badge-3d rounded-full px-2.5 py-0.5 text-[10px] font-bold ${card.badgeStyle}`}>
                {isActive ? '● Active View' : card.badgeText}
              </span>
            </div>

            <p className="mt-4 text-2xl font-extrabold tracking-tight text-white">
              {card.mainValue}
            </p>
            <p className="mt-1.5 text-xs text-slate-300">{card.subtitle}</p>
            <p className="mt-3 text-[11px] font-semibold text-cyan-300/90">
              {isActive ? 'Showing filtered SKUs below ↓' : 'Click to drill down →'}
            </p>
          </TiltCard>
        );
      })}
    </section>
  );
};

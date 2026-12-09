import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, Search } from 'lucide-react';
import type {
  AnalyzedProduct,
  DrilldownFilter,
  InventoryAnalysisResult,
  RiskStatus,
} from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';
import { exportSingleReorderPo } from '../utils/reportExporter';
import { getStoreEmoji } from '../utils/storeThemes';
import { SubPageBreadcrumb } from './SubPageBreadcrumb';
import { TiltCard } from './TiltCard';

interface KpiDrilldownPageProps {
  mode: DrilldownFilter;
  analysis: InventoryAnalysisResult;
  onChangeMode: (mode: DrilldownFilter) => void;
  onOpenShop: (category: string) => void;
  onBackToDashboard: () => void;
}

const MODE_META: Record<
  DrilldownFilter,
  { title: string; emoji: string; subtitle: string }
> = {
  all: {
    title: 'Total Stock & Revenue Breakdown',
    emoji: '📦',
    subtitle: 'Full mall warehouse inventory across all 8+ store categories.',
  },
  stockout: {
    title: 'Critical & Low Stockout Risks',
    emoji: '⚠️',
    subtitle: 'Items exhausting soonest with exact stockout dates and 14-day reorder PO actions.',
  },
  profit: {
    title: 'Profit Margin & Fast-Moving Leaders',
    emoji: '📈',
    subtitle: 'Top profit-generating SKUs ranked by 14-day net profit contribution (₹).',
  },
  deadstock: {
    title: 'Dead-Stock & Locked Capital Risk',
    emoji: '📉',
    subtitle: 'Slow-moving overstocked SKUs (30+ days cover) locking working capital in ₹.',
  },
};

const RISK_BADGE_STYLES: Record<RiskStatus, string> = {
  critical: 'border border-rose-400/45 bg-rose-500/20 text-rose-200',
  low: 'border border-amber-400/45 bg-amber-500/20 text-amber-200',
  optimal: 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
  overstock: 'border border-violet-400/45 bg-violet-500/20 text-violet-200',
};

export const KpiDrilldownPage: React.FC<KpiDrilldownPageProps> = ({
  mode,
  analysis,
  onChangeMode,
  onOpenShop,
  onBackToDashboard,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [poToast, setPoToast] = useState<string | null>(null);
  const meta = MODE_META[mode];

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analysis.products
      .filter((p) => {
        if (mode === 'stockout' && p.riskStatus !== 'critical' && p.riskStatus !== 'low') {
          return false;
        }
        if (mode === 'profit' && p.riskStatus === 'overstock') {
          return false;
        }
        if (mode === 'deadstock' && p.deadStockCapitalInr <= 0) {
          return false;
        }
        if (q) {
          const hay = `${p.sku} ${p.productName} ${p.category} ${p.storeName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (mode === 'profit') return b.estimatedProfit14dInr - a.estimatedProfit14dInr;
        if (mode === 'deadstock') return b.deadStockCapitalInr - a.deadStockCapitalInr;
        const aDays = a.daysUntilStockout ?? Number.POSITIVE_INFINITY;
        const bDays = b.daysUntilStockout ?? Number.POSITIVE_INFINITY;
        return aDays - bDays;
      });
  }, [analysis.products, mode, searchQuery]);

  const handleGeneratePo = (product: AnalyzedProduct) => {
    exportSingleReorderPo(product, analysis.referenceDate);
    const qty = product.reorderQty > 0 ? product.reorderQty : Math.max(10, product.safetyBufferUnits);
    setPoToast(
      `Generated Reorder PO for ${product.productName} (${product.sku}): +${qty} units · ${formatCurrency(qty * product.unitCost)}.`
    );
  };

  return (
    <div className="space-y-6">
      <SubPageBreadcrumb
        currentLabel={meta.title}
        emoji={meta.emoji}
        subtitle={meta.subtitle}
        onBackToDashboard={onBackToDashboard}
      />

      {/* Mode Switcher + Summary Strip */}
      <div className="perspective-1200 grid grid-cols-1 gap-4 sm:grid-cols-4">
        <TiltCard maxTiltDeg={4} className="p-4">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Matching SKUs</p>
          <p className="mt-1.5 text-2xl font-extrabold text-white">{rows.length}</p>
        </TiltCard>
        <TiltCard maxTiltDeg={4} className="p-4">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Total Retail Value</p>
          <p className="mt-1.5 text-2xl font-extrabold text-cyan-300">
            {formatCurrency(rows.reduce((s, r) => s + r.stockValueInr, 0))}
          </p>
        </TiltCard>
        <TiltCard maxTiltDeg={4} className="p-4">
          <p className="text-[11px] font-bold text-slate-400 uppercase">14d Net Profit</p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-300">
            {formatCurrency(rows.reduce((s, r) => s + r.estimatedProfit14dInr, 0))}
          </p>
        </TiltCard>
        <TiltCard maxTiltDeg={4} className="p-4">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Reorder Cost Needed</p>
          <p className="mt-1.5 text-2xl font-extrabold text-amber-300">
            {formatCurrency(rows.reduce((s, r) => s + r.reorderBudgetInr, 0))}
          </p>
        </TiltCard>
      </div>

      {/* Table Section */}
      <section className="glass-card rounded-2xl p-6" aria-label={meta.title}>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div
            className="inline-flex flex-wrap rounded-xl border border-white/10 bg-[#090812]/80 p-1"
            role="group"
            aria-label="Switch KPI drill-down page"
          >
            {(
              [
                ['all', '📦 Total Stock'],
                ['stockout', '⚠️ Critical Stockouts'],
                ['profit', '📈 Profit Margin'],
                ['deadstock', '📉 Dead Stock'],
              ] as Array<[DrilldownFilter, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={mode === k}
                onClick={() => onChangeMode(k)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === k ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU, shop, product…"
              aria-label="Search drill-down SKUs"
              className="w-60 rounded-xl border border-white/15 bg-[#090812]/80 py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {poToast && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-medium text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>{poToast}</span>
          </div>
        )}

        <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-[#090812]/90 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3.5">Product &amp; SKU</th>
                <th scope="col" className="px-4 py-3.5">Shop Category</th>
                <th scope="col" className="px-4 py-3.5 text-right">Stock / Velocity</th>
                <th scope="col" className="px-4 py-3.5 text-right">14d Net Profit</th>
                <th scope="col" className="px-4 py-3.5">Stockout Forecast</th>
                <th scope="col" className="px-4 py-3.5">Status</th>
                <th scope="col" className="px-4 py-3.5 text-right">Reorder PO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((p) => (
                <tr key={p.id} className="bg-white/[0.02] hover:bg-white/[0.06]">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-white">{p.productName}</p>
                    <p className="text-[11px] text-slate-400">
                      <span className="font-mono text-cyan-300">{p.sku}</span> · {p.storeName}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenShop(p.category)}
                      className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-cyan-200 transition hover:bg-white/15"
                    >
                      {getStoreEmoji(p.category)} {p.category} →
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <p className="font-semibold text-white">{p.currentStock} units</p>
                    <p className="text-[11px] text-slate-400">{p.dailySales}/day</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <p className="font-bold text-emerald-300">{formatCurrency(p.estimatedProfit14dInr)}</p>
                    <p className="text-[11px] text-slate-400">{p.marginPercent}% margin</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-slate-200">
                    {p.stockoutLabel}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${RISK_BADGE_STYLES[p.riskStatus]}`}
                    >
                      {p.riskLabel}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleGeneratePo(p)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/30"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Generate Reorder PO
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

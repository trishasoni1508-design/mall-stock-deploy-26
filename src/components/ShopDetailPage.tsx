import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileCheck2,
  IndianRupee,
  Package,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  AnalyzedProduct,
  InventoryAnalysisResult,
  RiskStatus,
  StoreTheme,
} from '../types/data';
import { buildShopPnLSlices, formatCurrency } from '../utils/intelligenceEngine';
import { exportSingleReorderPo } from '../utils/reportExporter';
import { ProfitBreakdownSection } from './ProfitBreakdownSection';
import { SubPageBreadcrumb } from './SubPageBreadcrumb';
import { TiltCard } from './TiltCard';

interface ShopDetailPageProps {
  categoryName: string;
  shopAnalysis: InventoryAnalysisResult;
  storeTheme: StoreTheme;
  onBackToDashboard: () => void;
}

type ShopStatusFilter = 'all' | 'healthy' | 'low' | 'critical';

const RISK_BADGE_STYLES: Record<RiskStatus, string> = {
  critical: 'border border-rose-400/45 bg-rose-500/20 text-rose-200',
  low: 'border border-amber-400/45 bg-amber-500/20 text-amber-200',
  optimal: 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
  overstock: 'border border-violet-400/45 bg-violet-500/20 text-violet-200',
};

export const ShopDetailPage: React.FC<ShopDetailPageProps> = ({
  categoryName,
  shopAnalysis,
  storeTheme,
  onBackToDashboard,
}) => {
  const [statusFilter, setStatusFilter] = useState<ShopStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [poToast, setPoToast] = useState<string | null>(null);

  const pnlSlices = useMemo(
    () => buildShopPnLSlices(shopAnalysis, categoryName),
    [shopAnalysis, categoryName]
  );

  const filteredSkus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shopAnalysis.products.filter((p) => {
      if (statusFilter === 'critical' && p.riskStatus !== 'critical') return false;
      if (statusFilter === 'low' && p.riskStatus !== 'low') return false;
      if (statusFilter === 'healthy' && p.riskStatus !== 'optimal' && p.riskStatus !== 'overstock') {
        return false;
      }
      if (q) {
        const hay = `${p.sku} ${p.productName} ${p.storeName} ${p.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [shopAnalysis.products, statusFilter, searchQuery]);

  const handleGeneratePo = (product: AnalyzedProduct) => {
    exportSingleReorderPo(product, shopAnalysis.referenceDate);
    const qty = product.reorderQty > 0 ? product.reorderQty : Math.max(10, product.safetyBufferUnits);
    const total = qty * product.unitCost;
    setPoToast(
      `Generated Reorder PO for ${product.productName} (${product.sku}): +${qty} units · ${formatCurrency(total)} at wholesale cost.`
    );
  };

  const atRiskCount = shopAnalysis.criticalCount + shopAnalysis.lowStockCount;

  return (
    <div className="space-y-6">
      <SubPageBreadcrumb
        currentLabel={`${categoryName} Store Intelligence`}
        emoji={storeTheme.emoji}
        subtitle={`Dedicated shop analytics, SKU stockout predictions, and P&L optimization for ${categoryName}.`}
        onBackToDashboard={onBackToDashboard}
      />

      {/* a) Shop-Specific KPI Summary Banner */}
      <section
        aria-label={`${categoryName} KPI Summary Banner`}
        className="perspective-1200 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <TiltCard maxTiltDeg={5} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Total Stock Value
            </span>
            <Package className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-white">
            {formatCurrency(shopAnalysis.totalStockValueInr)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {shopAnalysis.totalUnitsOnHand.toLocaleString('en-IN')} units across {shopAnalysis.products.length} SKUs
          </p>
        </TiltCard>

        <TiltCard maxTiltDeg={5} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Net Profit (14d)
            </span>
            <IndianRupee className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-emerald-300">
            {formatCurrency(shopAnalysis.totalProjectedProfit14dInr)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Avg margin: <span className="font-semibold text-white">{shopAnalysis.overallMarginPercent}%</span> · COGS {formatCurrency(shopAnalysis.totalCogs14dInr)}
          </p>
        </TiltCard>

        <TiltCard
          maxTiltDeg={5}
          className={`p-5 ${atRiskCount > 0 ? 'border-rose-400/50' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              At-Risk SKUs
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${atRiskCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-white">
            {atRiskCount} SKU{atRiskCount === 1 ? '' : 's'}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {shopAnalysis.criticalCount} Critical (&lt;3d) · {shopAnalysis.lowStockCount} Low (&lt;7d)
          </p>
        </TiltCard>

        <TiltCard maxTiltDeg={5} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Top Performing Item
            </span>
            <Award className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </div>
          <p className="mt-3 truncate text-lg font-extrabold text-white">
            {shopAnalysis.topProduct?.productName ?? 'N/A'}
          </p>
          <p className="mt-1 text-xs text-emerald-300">
            {shopAnalysis.topProduct
              ? `${formatCurrency(shopAnalysis.topProduct.estimatedProfit14dInr)} 14d profit (${shopAnalysis.topProduct.marginPercent}% margin)`
              : 'No active SKUs'}
          </p>
        </TiltCard>
      </section>

      {/* Shop P&L Breakdown Pie Chart + Explanation Card */}
      <ProfitBreakdownSection
        title={`${storeTheme.emoji} ${categoryName} Profit & Loss Breakdown`}
        subtitle="Hover or click Net Profit, COGS, or Dead-Stock Loss to inspect margin performance."
        centerLabel="14d Revenue"
        centerValue={formatCurrency(shopAnalysis.totalRevenue14dInr)}
        slices={pnlSlices}
      />

      {/* c) AI-Generated Plain-English Recommendations */}
      <section
        aria-label="AI Plain-English Margin and Stockout Recommendations"
        className="glass-card rounded-2xl p-6"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <span className="badge-3d flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-white">
              AI Margin &amp; Stockout Recommendations
            </h2>
            <p className="text-xs text-slate-400">
              Plain-English diagnosis of why specific {categoryName} items are risking stockout or leaking margin.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {shopAnalysis.recommendations.map((rec) => (
            <article
              key={rec.id}
              className={`rounded-xl border p-4 ${
                rec.severity === 'critical'
                  ? 'border-rose-500/40 bg-rose-950/30'
                  : rec.severity === 'warning'
                  ? 'border-amber-500/35 bg-amber-950/25'
                  : 'border-emerald-500/35 bg-emerald-950/20'
              }`}
            >
              <div className="flex items-center gap-2">
                {rec.severity === 'opportunity' ? (
                  <TrendingUp className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                ) : (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 ${
                      rec.severity === 'critical' ? 'text-rose-300' : 'text-amber-300'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <h3 className="text-sm font-bold text-white">{rec.title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{rec.explanation}</p>
            </article>
          ))}
        </div>
      </section>

      {/* b) Individual SKU-Level Predictive Intelligence Table */}
      <section
        aria-label={`${categoryName} SKU Predictive Intelligence Table`}
        className="glass-card rounded-2xl p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {storeTheme.emoji} {categoryName} SKU Stockout &amp; Reorder Intelligence
            </h2>
            <p className="text-xs text-slate-400">
              Showing {filteredSkus.length} of {shopAnalysis.products.length} SKUs · Click &quot;Generate Reorder PO&quot; to export a wholesale purchase order.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-xl border border-white/10 bg-[#090812]/80 p-1"
              role="group"
              aria-label="Filter shop SKUs by status"
            >
              {(
                [
                  ['all', 'All'],
                  ['healthy', 'Healthy'],
                  ['low', 'Low Stock'],
                  ['critical', 'Critical'],
                ] as Array<[ShopStatusFilter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={statusFilter === key}
                  onClick={() => setStatusFilter(key)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    statusFilter === key
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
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
                placeholder="Search SKU or product…"
                aria-label="Search shop SKUs"
                className="w-52 rounded-xl border border-white/15 bg-[#090812]/80 py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-slate-500"
              />
            </div>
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
                <th scope="col" className="px-4 py-3.5">Product &amp; Store</th>
                <th scope="col" className="px-4 py-3.5 text-right">Stock / Velocity</th>
                <th scope="col" className="px-4 py-3.5 text-right">Cost / Sell (₹)</th>
                <th scope="col" className="px-4 py-3.5 text-right">14d Net Profit</th>
                <th scope="col" className="px-4 py-3.5">Stockout Forecast</th>
                <th scope="col" className="px-4 py-3.5">Status</th>
                <th scope="col" className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredSkus.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                    No SKUs match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredSkus.map((p) => (
                  <tr
                    key={p.id}
                    className={
                      p.riskStatus === 'critical'
                        ? 'bg-rose-950/30 hover:bg-rose-950/45'
                        : 'bg-white/[0.02] hover:bg-white/[0.06]'
                    }
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-white">{p.productName}</p>
                      <p className="text-[11px] text-slate-400">
                        <span className="font-mono text-cyan-300">{p.sku}</span> · {p.storeName} · Reorder lvl: {p.reorderLevel}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <p className="font-semibold text-white">{p.currentStock} units</p>
                      <p className="text-[11px] text-slate-400">{p.dailySales}/day sales</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <p className="text-xs text-slate-300">Cost: {formatCurrency(p.unitCost)}</p>
                      <p className="text-xs font-semibold text-white">Sell: {formatCurrency(p.unitPrice)}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <p className="font-bold text-emerald-300">{formatCurrency(p.estimatedProfit14dInr)}</p>
                      <p className="text-[11px] text-slate-400">{p.marginPercent}% margin</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`text-xs font-semibold ${
                          p.riskStatus === 'critical'
                            ? 'text-rose-300'
                            : p.riskStatus === 'low'
                            ? 'text-amber-300'
                            : 'text-slate-200'
                        }`}
                      >
                        {p.stockoutLabel}
                      </span>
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

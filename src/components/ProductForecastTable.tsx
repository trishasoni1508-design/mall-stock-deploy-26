import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search, TableProperties } from 'lucide-react';
import type {
  AnalyzedProduct,
  DrilldownFilter,
  InventoryAnalysisResult,
  RiskStatus,
  StoreTheme,
} from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';
import { getStoreEmoji } from '../utils/storeThemes';

interface ProductForecastTableProps {
  analysis: InventoryAnalysisResult;
  activeDrilldown: DrilldownFilter;
  storeTheme: StoreTheme;
  onSelectDrilldown: (mode: DrilldownFilter) => void;
}

type SortField = 'days' | 'stockValue' | 'profit14d' | 'reorderBudget';

const RISK_BADGE_STYLES: Record<RiskStatus, string> = {
  critical: 'border border-rose-400/45 bg-rose-500/20 text-rose-200',
  low: 'border border-amber-400/45 bg-amber-500/20 text-amber-200',
  optimal: 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
  overstock: 'border border-violet-400/45 bg-violet-500/20 text-violet-200',
};

const DRILLDOWN_DESCRIPTIONS: Record<DrilldownFilter, string> = {
  all: 'Full Warehouse Inventory & SKU Stockout Forecast',
  stockout: 'Stockout Risk Drill-Down — Critical & Low-Stock SKUs Running Out Soonest',
  profit: 'Profit / Benefit Drill-Down — Top Fast-Moving Revenue & Margin Drivers',
  deadstock: 'Loss / Dead-Stock Risk Drill-Down — Slow-Moving SKUs Locking Working Capital',
};

export const ProductForecastTable: React.FC<ProductForecastTableProps> = ({
  analysis,
  activeDrilldown,
  storeTheme,
  onSelectDrilldown,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('days');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return analysis.products
      .filter((p) => {
        if (activeDrilldown === 'stockout' && p.riskStatus !== 'critical' && p.riskStatus !== 'low') {
          return false;
        }
        if (activeDrilldown === 'profit' && p.riskStatus === 'overstock') {
          return false;
        }
        if (activeDrilldown === 'deadstock' && p.deadStockCapitalInr <= 0) {
          return false;
        }
        if (query) {
          const hay = `${p.sku} ${p.productName} ${p.category} ${p.storeName} ${p.notes} ${p.stockoutLabel}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Default sort per drill-down mode if user hasn't overridden
        if (activeDrilldown === 'profit' && sortField === 'days') {
          return b.estimatedProfit14dInr - a.estimatedProfit14dInr;
        }
        if (activeDrilldown === 'deadstock' && sortField === 'days') {
          return b.deadStockCapitalInr - a.deadStockCapitalInr;
        }

        let cmp = 0;
        if (sortField === 'days') {
          const aDays = a.daysUntilStockout ?? Number.POSITIVE_INFINITY;
          const bDays = b.daysUntilStockout ?? Number.POSITIVE_INFINITY;
          cmp = aDays - bDays;
        } else if (sortField === 'stockValue') {
          cmp = a.stockValueInr - b.stockValueInr;
        } else if (sortField === 'profit14d') {
          cmp = a.estimatedProfit14dInr - b.estimatedProfit14dInr;
        } else {
          cmp = a.reorderBudgetInr - b.reorderBudgetInr;
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [analysis.products, activeDrilldown, searchQuery, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'days');
    }
  };

  const renderBadge = (product: AnalyzedProduct) => (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${RISK_BADGE_STYLES[product.riskStatus]}`}
    >
      {product.riskLabel}
    </span>
  );

  return (
    <section
      id="inventory-table"
      aria-label="Product Drill-Down Intelligence Table"
      className="glass-card rounded-2xl p-6"
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <TableProperties className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <h2 className="text-base font-bold text-white">
              {DRILLDOWN_DESCRIPTIONS[activeDrilldown]}
            </h2>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-slate-300">
              {storeTheme.emoji} {filteredProducts.length} of {analysis.products.length} SKUs
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex flex-wrap rounded-xl border border-white/10 bg-[#090812]/80 p-1"
            role="group"
            aria-label="Drill-down view switcher"
          >
            {(
              [
                ['all', '📦 All Stock'],
                ['stockout', '⚠️ Stockout Risk'],
                ['profit', '📈 Top Profit'],
                ['deadstock', '📉 Dead-Stock'],
              ] as Array<[DrilldownFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={activeDrilldown === key}
                onClick={() => onSelectDrilldown(key)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  activeDrilldown === key
                    ? 'bg-cyan-400 text-slate-950 shadow'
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
              placeholder="Search SKU, store, product…"
              aria-label="Search SKU rows"
              className="w-52 rounded-xl border border-white/15 bg-[#090812]/80 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 sm:w-60"
            />
          </div>
        </div>
      </div>

      {/* Frosted Responsive Table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead className="bg-[#090812]/90 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3.5">Product &amp; Store</th>
              <th scope="col" className="px-4 py-3.5">Category</th>
              <th scope="col" className="px-4 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('stockValue')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                >
                  Stock Value
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('profit14d')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                >
                  14d Est. Profit
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleSort('days')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                >
                  Predicted Stockout
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('reorderBudget')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                >
                  14-Day Reorder (₹)
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-4 py-3.5">Risk &amp; Velocity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                  No products match this drill-down filter. Click &quot;📦 All Stock&quot; to reset.
                </td>
              </tr>
            ) : (
              filteredProducts.map((p) => (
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
                      <span className="font-mono text-cyan-300">{p.sku}</span> · {p.storeName} ·{' '}
                      {formatCurrency(p.unitPrice)}/unit
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-slate-200">
                    <span className="mr-1.5" aria-hidden="true">
                      {getStoreEmoji(p.category)}
                    </span>
                    {p.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <p className="font-semibold text-white">
                      {formatCurrency(p.stockValueInr)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {p.currentStock.toLocaleString('en-IN')} units · {p.dailySales}/day
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <p className="font-bold text-emerald-300">
                      {formatCurrency(p.estimatedProfit14dInr)}
                    </p>
                    {p.deadStockCapitalInr > 0 && (
                      <p className="text-[11px] font-medium text-violet-300">
                        Locked: {formatCurrency(p.deadStockCapitalInr)}
                      </p>
                    )}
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
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    {p.reorderQty > 0 ? (
                      <>
                        <p className="font-bold text-white">
                          +{p.reorderQty.toLocaleString('en-IN')} units
                        </p>
                        <p className="text-[11px] font-semibold text-cyan-300">
                          {formatCurrency(p.reorderBudgetInr)}
                        </p>
                      </>
                    ) : (
                      <span className="text-xs font-medium text-emerald-300">
                        Buffered (₹0)
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">{renderBadge(p)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

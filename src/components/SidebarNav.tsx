import React from 'react';
import {
  Activity,
  Box,
  Download,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
} from 'lucide-react';
import type { DepartmentSummary, StoreTheme } from '../types/data';

interface SidebarNavProps {
  hasData: boolean;
  referenceDate: string;
  selectedStore: string;
  storeTheme: StoreTheme;
  departments: DepartmentSummary[];
  onSelectStore: (storeKey: string) => void;
  onLoadSample: () => void;
  onTriggerUpload: () => void;
  onExportReport: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  hasData,
  referenceDate,
  selectedStore,
  storeTheme,
  departments,
  onSelectStore,
  onLoadSample,
  onTriggerUpload,
  onExportReport,
}) => {
  const totalCritical = departments.reduce((s, d) => s + d.criticalCount, 0);

  return (
    <aside
      aria-label="Mall Store Navigation Sidebar"
      className="glass-sidebar text-slate-100 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:justify-between"
    >
      <div className="px-5 py-5">
        {/* Brand */}
        <div className="flex items-center justify-between lg:justify-start lg:gap-3">
          <div className="flex items-center gap-3">
            <span
              className="badge-3d inline-flex h-10 w-10 items-center justify-center rounded-xl text-white"
              style={{
                background: `linear-gradient(135deg, ${storeTheme.accentHex}, ${storeTheme.accentSecondaryHex})`,
              }}
            >
              <Activity className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-bold tracking-tight text-white">DataPulse AI</p>
              <p className="text-[11px] font-medium text-slate-400">
                3D Mall Stock Intelligence
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200 lg:hidden">
            {storeTheme.emoji} ₹ INR
          </span>
        </div>

        {/* Store Selector */}
        <nav aria-label="Mall Store Categories" className="mt-6 space-y-1.5">
          <p className="px-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Mall Store Zones
          </p>

          <button
            type="button"
            onClick={() => onSelectStore('ALL')}
            aria-pressed={selectedStore === 'ALL'}
            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              selectedStore === 'ALL'
                ? 'border border-cyan-400/40 bg-cyan-500/15 text-white shadow-lg shadow-cyan-500/10'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Store className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <span>🏬 All Mall Stores</span>
            </span>
            {totalCritical > 0 && (
              <span className="rounded-full bg-rose-500/90 px-2 py-0.5 text-[11px] font-bold text-white">
                {totalCritical}
              </span>
            )}
          </button>

          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
            {departments.map((dept) => {
              const isSelected = selectedStore === dept.name;
              return (
                <button
                  key={dept.name}
                  type="button"
                  onClick={() => onSelectStore(isSelected ? 'ALL' : dept.name)}
                  aria-pressed={isSelected}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                    isSelected
                      ? 'border border-white/25 bg-white/10 text-white shadow-lg'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span aria-hidden="true">{dept.emoji}</span>
                    <span className="truncate">{dept.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    {dept.criticalCount > 0 ? (
                      <span className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    )}
                    <span className="text-[11px] text-slate-400">{dept.productCount}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Quick Actions */}
        <div className="mt-6 hidden space-y-2 border-t border-white/10 pt-5 lg:block">
          <p className="px-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Controls
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 px-3 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-cyan-500"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Load Mall Sample Data (₹)
          </button>
          <button
            type="button"
            onClick={onTriggerUpload}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <Upload className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
            Upload CSV Dataset
          </button>
          {hasData && (
            <button
              type="button"
              onClick={onExportReport}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Export Excel-Safe Report
            </button>
          )}
        </div>
      </div>

      {/* Bottom Engine Status */}
      <div className="hidden border-t border-white/10 p-5 lg:block">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-cyan-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            100% Client-Side 3D AI
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
            <Box className="h-3 w-3 text-violet-300" aria-hidden="true" />
            Ref Date: <span className="font-mono text-slate-200">{referenceDate}</span>
          </p>
        </div>
      </div>
    </aside>
  );
};

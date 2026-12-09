import React from 'react';
import { ArrowLeft, ChevronRight, Home } from 'lucide-react';

interface SubPageBreadcrumbProps {
  currentLabel: string;
  emoji?: string;
  subtitle?: string;
  onBackToDashboard: () => void;
}

export const SubPageBreadcrumb: React.FC<SubPageBreadcrumbProps> = ({
  currentLabel,
  emoji,
  subtitle,
  onBackToDashboard,
}) => {
  return (
    <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex cursor-pointer items-center gap-1 font-medium text-cyan-300 transition hover:text-cyan-200"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            Main Dashboard
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="font-semibold text-white">
            {emoji ? `${emoji} ` : ''}
            {currentLabel}
          </span>
        </nav>
        {subtitle && <p className="text-xs text-slate-300">{subtitle}</p>}
      </div>

      <button
        type="button"
        onClick={onBackToDashboard}
        className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25 sm:self-center"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        ← Back to Main Dashboard
      </button>
    </div>
  );
};

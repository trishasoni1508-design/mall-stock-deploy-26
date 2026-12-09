import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search, TableProperties } from 'lucide-react';
import type { AnalysisResult } from '../types/data';
import { formatCurrency } from '../utils/intelligenceEngine';

interface DataAuditTableProps {
  analysis: AnalysisResult;
}

type StatusFilter = 'all' | 'anomaly' | 'normal';
type SortField = 'date' | 'amount' | 'percentFromAverage';

export const DataAuditTable: React.FC<DataAuditTableProps> = ({ analysis }) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const categories = useMemo(
    () => Array.from(new Set(analysis.records.map((r) => r.category))).sort(),
    [analysis.records]
  );

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return analysis.records
      .filter((row) => {
        if (statusFilter === 'anomaly' && !row.isAnomaly) return false;
        if (statusFilter === 'normal' && row.isAnomaly) return false;
        if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
        if (query) {
          const haystack = `${row.date} ${row.category} ${row.notes} ${row.anomalyReason ?? ''}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'date') {
          cmp = a.timestamp - b.timestamp || a.rawRowIndex - b.rawRowIndex;
        } else if (sortField === 'amount') {
          cmp = a.amount - b.amount;
        } else {
          cmp = Math.abs(a.percentFromAverage) - Math.abs(b.percentFromAverage);
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [analysis.records, statusFilter, categoryFilter, searchQuery, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'date');
    }
  };

  const normalCount = analysis.records.length - analysis.anomalies.length;

  return (
    <section
      aria-label="Daily Mall Stock Activity Log"
      className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <TableProperties className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-white">Daily Stock Activity Log</h2>
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
            Showing {filteredRecords.length} of {analysis.records.length}
          </span>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-950 p-1" role="group" aria-label="Filter stock rows by alert status">
            <button
              type="button"
              aria-pressed={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === 'all' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              All ({analysis.records.length})
            </button>
            <button
              type="button"
              aria-pressed={statusFilter === 'anomaly'}
              onClick={() => setStatusFilter('anomaly')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === 'anomaly' ? 'bg-rose-500 text-white' : 'text-rose-200 hover:text-white'
              }`}
            >
              Alerts ({analysis.anomalies.length})
            </button>
            <button
              type="button"
              aria-pressed={statusFilter === 'normal'}
              onClick={() => setStatusFilter('normal')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === 'normal' ? 'bg-emerald-500 text-slate-950' : 'text-emerald-200 hover:text-white'
              }`}
            >
              Normal ({normalCount})
            </button>
          </div>

          <select
            aria-label="Filter by mall department"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="cursor-pointer rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-100"
          >
            <option value="all">All Departments</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search date, department, notes…"
              aria-label="Search stock log rows"
              className="w-52 rounded-xl border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead className="bg-slate-950/90 text-xs font-semibold tracking-wide text-slate-400 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('date')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                >
                  Date
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-4 py-3">Mall Department</th>
              <th scope="col" className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('amount')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                >
                  Stock Value (₹)
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('percentFromAverage')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                >
                  vs. Daily Avg
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-4 py-3">Plain-English Insight &amp; Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                  No stock entries match your current filters.
                </td>
              </tr>
            ) : (
              filteredRecords.map((row) => (
                <tr
                  key={row.id}
                  className={
                    row.isAnomaly
                      ? 'bg-rose-950/30 text-rose-50 hover:bg-rose-950/45'
                      : 'bg-slate-900/40 text-slate-200 hover:bg-slate-800/50'
                  }
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-300">
                    {row.date}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-100">
                    {row.category}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                      row.isAnomaly
                        ? 'text-rose-300'
                        : row.amount < 0
                        ? 'text-amber-300'
                        : 'text-slate-100'
                    }`}
                  >
                    {formatCurrency(row.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {row.isAnomaly ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/50 bg-rose-500/20 px-2.5 py-0.5 text-xs font-bold text-rose-200">
                        ● Anomaly
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                        ✓ Normal
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-slate-300">
                    {row.percentFromAverage >= 0 ? '+' : ''}
                    {Math.round(row.percentFromAverage)}%
                  </td>
                  <td className="max-w-md px-4 py-3 text-xs leading-relaxed">
                    {row.isAnomaly && row.anomalyReason ? (
                      <span className="font-medium text-rose-200">{row.anomalyReason}</span>
                    ) : (
                      <span className="text-slate-400">{row.notes}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

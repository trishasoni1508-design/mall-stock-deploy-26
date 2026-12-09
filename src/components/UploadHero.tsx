import React, { useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { AnomalyMethod } from '../types/data';

interface UploadHeroProps {
  datasetLabel: string;
  recordCount: number;
  hasData: boolean;
  method: AnomalyMethod;
  zThreshold: number;
  iqrMultiplier: number;
  warnings: string[];
  errorMessage: string | null;
  onLoadSample: () => void;
  onUploadFile: (file: File) => void;
  onDownloadSampleCsv: () => void;
  onExportReport: () => void;
  onMethodChange: (method: AnomalyMethod) => void;
  onZThresholdChange: (threshold: number) => void;
  onIqrMultiplierChange: (multiplier: number) => void;
}

export const UploadHero: React.FC<UploadHeroProps> = ({
  datasetLabel,
  recordCount,
  hasData,
  method,
  zThreshold,
  iqrMultiplier,
  warnings,
  errorMessage,
  onLoadSample,
  onUploadFile,
  onDownloadSampleCsv,
  onExportReport,
  onMethodChange,
  onZThresholdChange,
  onIqrMultiplierChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelection = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onUploadFile(files[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileSelection(e.dataTransfer.files);
  };

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Top brand & primary action bar */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                    DataPulse AI
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Mall Inventory · ₹ INR
                  </span>
                </div>
                <p className="text-sm text-slate-300">
                  Mall Inventory &amp; Stock Intelligence Dashboard — Spot supply spikes, shortages &amp; 7-day stock demand
                </p>
              </div>
            </div>
          </div>

          {/* Primary buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-500 active:scale-[0.99]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Load Mall Stock Sample Data (₹)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-cyan-500/60 hover:bg-slate-800"
            >
              <Upload className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              Upload CSV
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              aria-label="Upload mall stock CSV file"
              onChange={(e) => {
                handleFileSelection(e.target.files);
                e.target.value = '';
              }}
            />

            {hasData && (
              <button
                type="button"
                onClick={onExportReport}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export Insights Report
              </button>
            )}
          </div>
        </div>

        {/* Drag & drop ingestion bar + plain-English alert sensitivity controls */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col justify-between gap-3 rounded-2xl border border-dashed px-4 py-3.5 transition sm:flex-row sm:items-center lg:col-span-7 ${
              isDragging
                ? 'border-cyan-400 bg-cyan-500/10'
                : 'border-slate-700/90 bg-slate-900/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-cyan-300">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">
                  {hasData ? (
                    <>
                      Active Dataset: <span className="text-cyan-300">{datasetLabel}</span>{' '}
                      <span className="text-slate-400">({recordCount} days)</span>
                    </>
                  ) : (
                    'Drop any mall stock CSV file here (Date, Department, Amount)'
                  )}
                </p>
                <p className="text-xs text-slate-400">
                  Works privately in your browser — supports ₹ amounts and automatic column matching.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDownloadSampleCsv}
              className="shrink-0 cursor-pointer self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-cyan-300 underline-offset-4 transition hover:bg-slate-800 hover:underline sm:self-center"
            >
              Download sample .csv
            </button>
          </div>

          {/* Plain-English Alert Controls */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-3 lg:col-span-5"
            role="region"
            aria-label="Stock alert sensitivity controls"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Alert Style:
              </span>
              <div className="inline-flex rounded-lg bg-slate-950 p-1" role="group" aria-label="Stock alert detection mode">
                <button
                  type="button"
                  aria-pressed={method === 'zscore'}
                  onClick={() => onMethodChange('zscore')}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition ${
                    method === 'zscore'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Daily Avg Check
                </button>
                <button
                  type="button"
                  aria-pressed={method === 'iqr'}
                  onClick={() => onMethodChange('iqr')}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition ${
                    method === 'iqr'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Typical Range Check
                </button>
              </div>
            </div>

            {method === 'zscore' ? (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="font-medium text-slate-400">Sensitivity:</span>
                <select
                  aria-label="Stock alert sensitivity level"
                  value={zThreshold}
                  onChange={(e) => onZThresholdChange(Number(e.target.value))}
                  className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-100"
                >
                  <option value={1.8}>High (Catch Early)</option>
                  <option value={2.0}>Balanced (Recommended)</option>
                  <option value={2.5}>Strict (Major Shifts)</option>
                </select>
              </label>
            ) : (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="font-medium text-slate-400">Sensitivity:</span>
                <select
                  aria-label="Typical range sensitivity level"
                  value={iqrMultiplier}
                  onChange={(e) => onIqrMultiplierChange(Number(e.target.value))}
                  className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-100"
                >
                  <option value={1.5}>Balanced (Recommended)</option>
                  <option value={2.0}>Strict (Major Shifts)</option>
                </select>
              </label>
            )}
          </div>
        </div>

        {/* Error & Warning banners */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {warnings.length > 0 && !errorMessage && (
          <div
            role="status"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <div className="space-y-0.5">
              {warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

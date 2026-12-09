import React, { useState } from 'react';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  PlusCircle,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { StoreTheme } from '../types/data';

interface TopActionHeaderProps {
  datasetLabel: string;
  productCount: number;
  hasData: boolean;
  showDatasetBanner?: boolean;
  storeTheme: StoreTheme;
  warnings: string[];
  errorMessage: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenAddShop: () => void;
  onLoadSample: () => void;
  onUploadFile: (file: File) => void;
  onDownloadSampleCsv: () => void;
  onExportReport: () => void;
}

export const TopActionHeader: React.FC<TopActionHeaderProps> = ({
  datasetLabel,
  productCount,
  hasData,
  showDatasetBanner = true,
  storeTheme,
  warnings,
  errorMessage,
  fileInputRef,
  onOpenAddShop,
  onLoadSample,
  onUploadFile,
  onDownloadSampleCsv,
  onExportReport,
}) => {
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
    <header className="border-b border-white/10 bg-[#0d0b1a]/75 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {storeTheme.greeting}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${storeTheme.badgeClass}`}
              >
                <span aria-hidden="true">{storeTheme.emoji}</span>
                {storeTheme.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Click any 3D store tower, KPI card, or pie slice to inspect dedicated predictions, margins, and PO actions in ₹.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAddShop}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              + Add New Shop / Category
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              style={{
                background: `linear-gradient(135deg, ${storeTheme.accentHex}, ${storeTheme.accentSecondaryHex})`,
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.99]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Load Mall Stock Sample Data (₹)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:bg-white/10"
            >
              <Upload className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              Upload CSV
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              aria-label="Upload mall inventory CSV file"
              onChange={(e) => {
                handleFileSelection(e.target.files);
                e.target.value = '';
              }}
            />

            {hasData && (
              <button
                type="button"
                onClick={onExportReport}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export Report
              </button>
            )}
          </div>
        </div>

        {/* Frosted Drag & Drop CSV Zone (shown on Main Dashboard only) */}
        {showDatasetBanner && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`mt-4 flex flex-col justify-between gap-3 rounded-xl border border-dashed px-4 py-3 transition sm:flex-row sm:items-center ${
              isDragging
                ? 'border-cyan-400 bg-cyan-500/10'
                : 'border-white/15 bg-white/[0.03]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-cyan-300">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-200">
                  {hasData ? (
                    <>
                      Active Dataset: <span className="font-semibold text-cyan-300">{datasetLabel}</span>{' '}
                      <span className="text-slate-400">({productCount} SKUs loaded)</span>
                    </>
                  ) : (
                    'Drag & drop any mall CSV file here (Product, Category, Current_Stock, Daily_Sales, Unit_Cost_INR, Unit_Price_INR)'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDownloadSampleCsv}
              className="shrink-0 cursor-pointer self-start rounded-lg px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-white/10 sm:self-center"
            >
              Download 32-SKU sample .csv
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {warnings.length > 0 && !errorMessage && (
          <div
            role="status"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/40 px-4 py-2.5 text-xs text-amber-200"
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

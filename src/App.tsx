import { useMemo, useState } from 'react';
import { BrainCircuit, Sparkles, UploadCloud } from 'lucide-react';
import { DataAuditTable } from './components/DataAuditTable';
import { KpiCards } from './components/KpiCards';
import { PatternInsightsPanel } from './components/PatternInsightsPanel';
import { TimeSeriesForecastChart } from './components/TimeSeriesForecastChart';
import { UploadHero } from './components/UploadHero';
import type { AnomalyMethod, RawRecord } from './types/data';
import { parseCsvData } from './utils/csvParser';
import { runIntelligenceAnalysis } from './utils/intelligenceEngine';
import { exportInsightsCsvReport } from './utils/reportExporter';
import { getSampleBusinessData, getSampleCsvString } from './utils/sampleData';

const SAMPLE_DATASET_LABEL = 'Indian Mall Stock Sample (30 Days · ₹)';

export function App() {
  const [records, setRecords] = useState<RawRecord[]>(() => getSampleBusinessData());
  const [datasetLabel, setDatasetLabel] = useState<string>(SAMPLE_DATASET_LABEL);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [method, setMethod] = useState<AnomalyMethod>('zscore');
  const [zThreshold, setZThreshold] = useState<number>(2.0);
  const [iqrMultiplier, setIqrMultiplier] = useState<number>(1.5);

  const analysis = useMemo(() => {
    if (records.length === 0) return null;
    return runIntelligenceAnalysis(records, {
      method,
      zThreshold,
      iqrMultiplier,
    });
  }, [records, method, zThreshold, iqrMultiplier]);

  const handleLoadSample = () => {
    setErrorMessage(null);
    setWarnings([]);
    setRecords(getSampleBusinessData());
    setDatasetLabel(SAMPLE_DATASET_LABEL);
  };

  const handleUploadFile = async (file: File) => {
    setErrorMessage(null);
    setWarnings([]);

    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setErrorMessage('Please upload a valid .csv file.');
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseCsvData(text);
      setRecords(parsed.records);
      setDatasetLabel(file.name);
      setWarnings(parsed.warnings);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to parse the uploaded CSV file.';
      setErrorMessage(message);
    }
  };

  const handleDownloadSampleCsv = () => {
    const csv = getSampleCsvString();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'indian-mall-stock-sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportReport = () => {
    if (!analysis) return;
    exportInsightsCsvReport(analysis, datasetLabel);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <UploadHero
        datasetLabel={datasetLabel}
        recordCount={records.length}
        hasData={Boolean(analysis)}
        method={method}
        zThreshold={zThreshold}
        iqrMultiplier={iqrMultiplier}
        warnings={warnings}
        errorMessage={errorMessage}
        onLoadSample={handleLoadSample}
        onUploadFile={handleUploadFile}
        onDownloadSampleCsv={handleDownloadSampleCsv}
        onExportReport={handleExportReport}
        onMethodChange={setMethod}
        onZThresholdChange={setZThreshold}
        onIqrMultiplierChange={setIqrMultiplier}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {analysis ? (
          <>
            <KpiCards analysis={analysis} />
            <TimeSeriesForecastChart analysis={analysis} />
            <PatternInsightsPanel analysis={analysis} />
            <DataAuditTable analysis={analysis} />
          </>
        ) : (
          <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300">
              <BrainCircuit className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-white">Ready to Track Mall Inventory</h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">
              Upload any mall stock CSV with Date, Department, and Amount columns or click below to
              load 30 days of Indian mall inventory data in ₹.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Load Mall Stock Sample Data (₹)
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                or drag &amp; drop a CSV above
              </span>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-900 py-5 text-center text-xs text-slate-500">
        DataPulse AI — Mall Inventory &amp; Stock Intelligence Dashboard (₹ INR) · 100% Client-Side
      </footer>
    </div>
  );
}

export default App;

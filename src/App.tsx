import { useMemo, useRef, useState } from 'react';
import { BrainCircuit, Sparkles, UploadCloud } from 'lucide-react';
import { AnalyticsChartsGrid } from './components/AnalyticsChartsGrid';
import { IsometricMallStage } from './components/IsometricMallStage';
import { KpiCards } from './components/KpiCards';
import { ProductForecastTable } from './components/ProductForecastTable';
import { SidebarNav } from './components/SidebarNav';
import { TopActionHeader } from './components/TopActionHeader';
import type { DrilldownFilter, ProductInventoryRow } from './types/data';
import { parseCsvData } from './utils/csvParser';
import { runInventoryAnalysis } from './utils/intelligenceEngine';
import { exportInsightsCsvReport } from './utils/reportExporter';
import { getSampleCsvString, getSampleMallInventoryData } from './utils/sampleData';
import { getStoreTheme } from './utils/storeThemes';

const SAMPLE_DATASET_LABEL = '3D Mall Stores Sample (16 SKUs · ₹ INR)';

export function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [products, setProducts] = useState<ProductInventoryRow[]>(() =>
    getSampleMallInventoryData()
  );
  const [datasetLabel, setDatasetLabel] = useState<string>(SAMPLE_DATASET_LABEL);
  const [selectedStore, setSelectedStore] = useState<string>('ALL');
  const [activeDrilldown, setActiveDrilldown] = useState<DrilldownFilter>('all');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fullAnalysis = useMemo(() => {
    if (products.length === 0) return null;
    return runInventoryAnalysis(products);
  }, [products]);

  const filteredAnalysis = useMemo(() => {
    if (!fullAnalysis) return null;
    if (selectedStore === 'ALL') return fullAnalysis;
    const subset = products.filter((p) => p.category === selectedStore);
    return runInventoryAnalysis(subset.length > 0 ? subset : products, fullAnalysis.referenceDate);
  }, [fullAnalysis, products, selectedStore]);

  const storeTheme = useMemo(() => getStoreTheme(selectedStore), [selectedStore]);

  const handleLoadSample = () => {
    setErrorMessage(null);
    setWarnings([]);
    setSelectedStore('ALL');
    setActiveDrilldown('all');
    setProducts(getSampleMallInventoryData());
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
      setProducts(parsed.products);
      setDatasetLabel(file.name);
      setSelectedStore('ALL');
      setActiveDrilldown('all');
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
    link.download = 'mall-3d-inventory-sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportReport = () => {
    if (!filteredAnalysis) return;
    exportInsightsCsvReport(filteredAnalysis, `${datasetLabel}-${storeTheme.label}`);
  };

  const handleKpiDrilldown = (mode: DrilldownFilter) => {
    setActiveDrilldown(mode);
    const tableEl = document.getElementById('inventory-table');
    if (tableEl) {
      tableEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div className="cosmic-bg min-h-screen text-slate-100">
      <SidebarNav
        hasData={Boolean(filteredAnalysis)}
        referenceDate={filteredAnalysis?.referenceDate ?? '2026-12-09'}
        selectedStore={selectedStore}
        storeTheme={storeTheme}
        departments={fullAnalysis?.departmentBreakdown ?? []}
        onSelectStore={setSelectedStore}
        onLoadSample={handleLoadSample}
        onTriggerUpload={() => fileInputRef.current?.click()}
        onExportReport={handleExportReport}
      />

      <div className="lg:pl-64">
        <TopActionHeader
          datasetLabel={datasetLabel}
          productCount={filteredAnalysis?.products.length ?? 0}
          hasData={Boolean(filteredAnalysis)}
          selectedStore={selectedStore}
          storeTheme={storeTheme}
          warnings={warnings}
          errorMessage={errorMessage}
          fileInputRef={fileInputRef}
          onResetStore={() => setSelectedStore('ALL')}
          onLoadSample={handleLoadSample}
          onUploadFile={handleUploadFile}
          onDownloadSampleCsv={handleDownloadSampleCsv}
          onExportReport={handleExportReport}
        />

        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {filteredAnalysis && fullAnalysis ? (
            <>
              <KpiCards
                analysis={filteredAnalysis}
                activeDrilldown={activeDrilldown}
                onSelectDrilldown={handleKpiDrilldown}
              />

              <IsometricMallStage
                allDepartments={fullAnalysis.departmentBreakdown}
                filteredAnalysis={filteredAnalysis}
                selectedStore={selectedStore}
                storeTheme={storeTheme}
                onSelectStore={setSelectedStore}
              />

              <AnalyticsChartsGrid
                filteredAnalysis={filteredAnalysis}
                allDepartments={fullAnalysis.departmentBreakdown}
                storeTheme={storeTheme}
              />

              <ProductForecastTable
                analysis={filteredAnalysis}
                activeDrilldown={activeDrilldown}
                storeTheme={storeTheme}
                onSelectDrilldown={setActiveDrilldown}
              />
            </>
          ) : (
            <section className="glass-card flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300">
                <BrainCircuit className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-white">
                3D Mall Stock Intelligence Ready
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-400">
                Load our 16-SKU Mall Inventory sample or upload any CSV to launch the 3D store visualizer and stockout predictions.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Load Mall Stock Sample Data (₹)
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  or drop a CSV file above
                </span>
              </div>
            </section>
          )}
        </main>

        <footer className="border-t border-white/10 py-5 text-center text-xs text-slate-400">
          DataPulse AI — 3D Interactive Mall Inventory &amp; Stock Intelligence Dashboard (₹ INR)
        </footer>
      </div>
    </div>
  );
}

export default App;

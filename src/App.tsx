import { useMemo, useRef, useState } from 'react';
import { BrainCircuit, Sparkles, UploadCloud } from 'lucide-react';
import { AddShopModal } from './components/AddShopModal';
import { AnalyticsChartsGrid } from './components/AnalyticsChartsGrid';
import { IsometricMallStage } from './components/IsometricMallStage';
import { KpiCards } from './components/KpiCards';
import { KpiDrilldownPage } from './components/KpiDrilldownPage';
import { ProfitBreakdownSection } from './components/ProfitBreakdownSection';
import { ShopDetailPage } from './components/ShopDetailPage';
import { SidebarNav } from './components/SidebarNav';
import { TopActionHeader } from './components/TopActionHeader';
import type { ActiveView, DrilldownFilter, ProductInventoryRow } from './types/data';
import { parseCsvData } from './utils/csvParser';
import {
  buildMallCategoryProfitSlices,
  formatCurrency,
  runInventoryAnalysis,
} from './utils/intelligenceEngine';
import { exportInsightsCsvReport } from './utils/reportExporter';
import { getSampleCsvString, getSampleMallInventoryData } from './utils/sampleData';
import { getStoreTheme } from './utils/storeThemes';

const SAMPLE_DATASET_LABEL = '8-Store Mall Inventory (32 SKUs · ₹ INR)';

export function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [products, setProducts] = useState<ProductInventoryRow[]>(() =>
    getSampleMallInventoryData()
  );
  const [datasetLabel, setDatasetLabel] = useState<string>(SAMPLE_DATASET_LABEL);
  const [activeView, setActiveView] = useState<ActiveView>({ type: 'dashboard' });
  const [isAddShopOpen, setIsAddShopOpen] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fullAnalysis = useMemo(() => {
    if (products.length === 0) return null;
    return runInventoryAnalysis(products);
  }, [products]);

  const mallProfitSlices = useMemo(() => {
    if (!fullAnalysis) return [];
    return buildMallCategoryProfitSlices(fullAnalysis.departmentBreakdown);
  }, [fullAnalysis]);

  const shopAnalysis = useMemo(() => {
    if (!fullAnalysis || activeView.type !== 'shop') return null;
    const subset = products.filter((p) => p.category === activeView.category);
    return runInventoryAnalysis(subset, fullAnalysis.referenceDate);
  }, [fullAnalysis, activeView, products]);

  const activeCategoryKey = activeView.type === 'shop' ? activeView.category : 'ALL';
  const storeTheme = useMemo(() => getStoreTheme(activeCategoryKey), [activeCategoryKey]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleNavigateDashboard = () => {
    setActiveView({ type: 'dashboard' });
    scrollToTop();
  };

  const handleOpenShop = (category: string) => {
    setActiveView({ type: 'shop', category });
    scrollToTop();
  };

  const handleOpenKpiPage = (mode: DrilldownFilter) => {
    setActiveView({ type: 'kpi', mode });
    scrollToTop();
  };

  const handleAddShopProduct = (newProduct: ProductInventoryRow) => {
    setProducts((prev) => [...prev, newProduct]);
    setActiveView({ type: 'shop', category: newProduct.category });
    scrollToTop();
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setWarnings([]);
    setProducts(getSampleMallInventoryData());
    setDatasetLabel(SAMPLE_DATASET_LABEL);
    setActiveView({ type: 'dashboard' });
    scrollToTop();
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
      setActiveView({ type: 'dashboard' });
      setWarnings(parsed.warnings);
      scrollToTop();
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
    link.download = 'mall-8store-inventory-sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportReport = () => {
    const targetAnalysis = activeView.type === 'shop' && shopAnalysis ? shopAnalysis : fullAnalysis;
    if (!targetAnalysis) return;
    exportInsightsCsvReport(targetAnalysis, `${datasetLabel}-${storeTheme.label}`);
  };

  return (
    <div className="cosmic-bg min-h-screen text-slate-100">
      <SidebarNav
        hasData={Boolean(fullAnalysis)}
        referenceDate={fullAnalysis?.referenceDate ?? '2026-12-09'}
        activeView={activeView}
        storeTheme={storeTheme}
        departments={fullAnalysis?.departmentBreakdown ?? []}
        onNavigateDashboard={handleNavigateDashboard}
        onOpenShop={handleOpenShop}
        onOpenAddShop={() => setIsAddShopOpen(true)}
        onLoadSample={handleLoadSample}
        onTriggerUpload={() => fileInputRef.current?.click()}
        onExportReport={handleExportReport}
      />

      <div className="lg:pl-64">
        <TopActionHeader
          datasetLabel={datasetLabel}
          productCount={
            activeView.type === 'shop' && shopAnalysis
              ? shopAnalysis.products.length
              : fullAnalysis?.products.length ?? 0
          }
          hasData={Boolean(fullAnalysis)}
          showDatasetBanner={activeView.type === 'dashboard'}
          storeTheme={storeTheme}
          warnings={warnings}
          errorMessage={errorMessage}
          fileInputRef={fileInputRef}
          onOpenAddShop={() => setIsAddShopOpen(true)}
          onLoadSample={handleLoadSample}
          onUploadFile={handleUploadFile}
          onDownloadSampleCsv={handleDownloadSampleCsv}
          onExportReport={handleExportReport}
        />

        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {!fullAnalysis ? (
            <section className="glass-card flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300">
                <BrainCircuit className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-white">
                3D Mall Stock Intelligence Ready
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-400">
                Load our 8-Store Mall Inventory sample or upload any CSV to explore dedicated store pages, profit analytics, and stockout forecasts.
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
          ) : activeView.type === 'shop' && shopAnalysis ? (
            <ShopDetailPage
              categoryName={activeView.category}
              shopAnalysis={shopAnalysis}
              storeTheme={storeTheme}
              onBackToDashboard={handleNavigateDashboard}
            />
          ) : activeView.type === 'kpi' ? (
            <KpiDrilldownPage
              mode={activeView.mode}
              analysis={fullAnalysis}
              onChangeMode={handleOpenKpiPage}
              onOpenShop={handleOpenShop}
              onBackToDashboard={handleNavigateDashboard}
            />
          ) : (
            <>
              <KpiCards
                analysis={fullAnalysis}
                onOpenKpiPage={handleOpenKpiPage}
              />

              <IsometricMallStage
                allDepartments={fullAnalysis.departmentBreakdown}
                analysis={fullAnalysis}
                storeTheme={storeTheme}
                onOpenShop={handleOpenShop}
              />

              <ProfitBreakdownSection
                title="Interactive Mall Profit Share Breakdown (All Categories)"
                subtitle="Hover or click any category slice to inspect net profit contribution, margin leaks, and next steps."
                centerLabel="14d Net Profit"
                centerValue={formatCurrency(fullAnalysis.totalProjectedProfit14dInr)}
                slices={mallProfitSlices}
                onSliceNavigate={handleOpenShop}
              />

              <AnalyticsChartsGrid
                analysis={fullAnalysis}
                allDepartments={fullAnalysis.departmentBreakdown}
                storeTheme={storeTheme}
                onOpenShop={handleOpenShop}
              />
            </>
          )}
        </main>

        <footer className="border-t border-white/10 py-5 text-center text-xs text-slate-400">
          DataPulse AI — 3D Interactive Mall Inventory &amp; Stock Intelligence Dashboard (₹ INR)
        </footer>
      </div>

      <AddShopModal
        isOpen={isAddShopOpen}
        onClose={() => setIsAddShopOpen(false)}
        onAddShopProduct={handleAddShopProduct}
      />
    </div>
  );
}

export default App;

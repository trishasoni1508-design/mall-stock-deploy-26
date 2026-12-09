import React, { useEffect, useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import type { ProductInventoryRow } from '../types/data';
import { registerCustomStoreEmoji } from '../utils/storeThemes';

const EMOJI_PRESETS = ['🏪', '🏠', '⌚', '📚', '🎮', '💎', '☕', '🌿'];

interface AddShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddShopProduct: (product: ProductInventoryRow) => void;
}

export const AddShopModal: React.FC<AddShopModalProps> = ({
  isOpen,
  onClose,
  onAddShopProduct,
}) => {
  const [categoryName, setCategoryName] = useState('');
  const [emoji, setEmoji] = useState('🏪');
  const [storeName, setStoreName] = useState('');
  const [productName, setProductName] = useState('');
  const [sku, setSku] = useState('');
  const [currentStock, setCurrentStock] = useState('45');
  const [dailySales, setDailySales] = useState('8');
  const [unitCost, setUnitCost] = useState('1200');
  const [unitPrice, setUnitPrice] = useState('1899');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanCategory = categoryName.trim();
    const cleanProduct = productName.trim();
    if (!cleanCategory || !cleanProduct) {
      setFormError('Please enter both a Shop / Category Name and an initial Product Name.');
      return;
    }

    const stockNum = Math.max(0, Number(currentStock) || 0);
    const salesNum = Math.max(0, Number(dailySales) || 0);
    const costNum = Math.max(1, Number(unitCost) || 1);
    const priceNum = Math.max(1, Number(unitPrice) || 1);

    registerCustomStoreEmoji(cleanCategory, emoji);

    const generatedSku =
      sku.trim().toUpperCase() ||
      `${cleanCategory.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'SHP'}-${Math.floor(100 + Math.random() * 899)}`;

    onAddShopProduct({
      id: `custom-${Date.now()}-${generatedSku}`,
      sku: generatedSku,
      productName: cleanProduct,
      category: cleanCategory,
      storeName: storeName.trim() || `${cleanCategory} Flagship`,
      currentStock: stockNum,
      dailySales: salesNum,
      unitCost: costNum,
      unitPrice: priceNum,
      reorderLevel: Math.max(5, Math.round(salesNum * 7)),
      lastUpdated: '2026-12-09',
      notes: 'Custom shop added via dashboard',
      rawRowIndex: 999,
    });

    setCategoryName('');
    setStoreName('');
    setProductName('');
    setSku('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-shop-modal-title"
    >
      <div className="glass-card w-full max-w-lg rounded-2xl border border-cyan-400/30 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            <h2 id="add-shop-modal-title" className="text-lg font-bold text-white">
              Add New Shop / Category
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add New Shop modal"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-300">
              Shop / Category Name *
              <input
                type="text"
                required
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="e.g., Luxury Watches"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-300">
              Store / Floor Location
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g., Atrium Level 2"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </label>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300">Choose Store Icon</span>
            <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Store icon selector">
              {EMOJI_PRESETS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  aria-pressed={emoji === item}
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-lg transition ${
                    emoji === item
                      ? 'border-cyan-400 bg-cyan-500/20'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-slate-300 sm:col-span-2">
              Initial Product Name *
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Chronograph Steel Watch"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-300">
              SKU Code
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Auto"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block text-xs font-semibold text-slate-300">
              Current Stock
              <input
                type="number"
                min={0}
                value={currentStock}
                onChange={(e) => setCurrentStock(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-300">
              Daily Sales
              <input
                type="number"
                min={0}
                step="0.5"
                value={dailySales}
                onChange={(e) => setDailySales(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-300">
              Unit Cost (₹)
              <input
                type="number"
                min={1}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-300">
              Selling Price (₹)
              <input
                type="number"
                min={1}
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090812]/90 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
            >
              Create Shop &amp; Open Page
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

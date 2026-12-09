import type { RawRecord } from '../types/data';
import { parseNormalizedDate } from './csvParser';

interface SampleRowSeed {
  date: string;
  category: string;
  amount: number;
  notes: string;
}

/**
 * 30 realistic days of Indian Shopping Mall / Supermarket stock & inventory records (in ₹ INR).
 * Departments: Groceries & FMCG, Fashion & Apparel, Electronics & Gadgets, Home & Kitchen, Beauty & Personal Care.
 * Includes 3 clear real-world stock anomalies:
 *  1) ₹2,85,000 incoming spike in Electronics & Gadgets (Weekend Mega Sale prep)
 *  2) ₹12,000 sudden drop in Groceries & FMCG (Supplier transport delay / stockout risk)
 *  3) ₹2,40,000 festive/weekend surge in Fashion & Apparel
 */
const SAMPLE_SEEDS: SampleRowSeed[] = [
  { date: '2026-11-09', category: 'Groceries & FMCG', amount: 96000, notes: 'Monday morning fresh produce & staples restock' },
  { date: '2026-11-10', category: 'Fashion & Apparel', amount: 99500, notes: 'Midweek casual wear replenishment' },
  { date: '2026-11-11', category: 'Home & Kitchen', amount: 101000, notes: 'Cookware and dining inventory arrival' },
  { date: '2026-11-12', category: 'Beauty & Personal Care', amount: 104000, notes: 'Skincare & fragrance counter restock' },
  { date: '2026-11-13', category: 'Electronics & Gadgets', amount: 112000, notes: 'Friday smartphone & accessory stock prep' },
  { date: '2026-11-14', category: 'Groceries & FMCG', amount: 115000, notes: 'Saturday high-footfall supermarket restock' },
  { date: '2026-11-15', category: 'Home & Kitchen', amount: 103500, notes: 'Sunday home decor & appliance replenishment' },
  { date: '2026-11-16', category: 'Beauty & Personal Care', amount: 98000, notes: 'Routine cosmetics distributor delivery' },
  { date: '2026-11-17', category: 'Electronics & Gadgets', amount: 285000, notes: 'Weekend Mega Sale prep — bulk TV & smartphone shipment' },
  { date: '2026-11-18', category: 'Groceries & FMCG', amount: 105000, notes: 'Packaged food and dairy restock' },
  { date: '2026-11-19', category: 'Fashion & Apparel', amount: 109000, notes: 'Ethnic & winter collection shelf refill' },
  { date: '2026-11-20', category: 'Electronics & Gadgets', amount: 114000, notes: 'Friday audio & laptop accessories delivery' },
  { date: '2026-11-21', category: 'Fashion & Apparel', amount: 118500, notes: 'Saturday family shopping rush stock' },
  { date: '2026-11-22', category: 'Home & Kitchen', amount: 106000, notes: 'Weekend kitchenware & bedding refill' },
  { date: '2026-11-23', category: 'Beauty & Personal Care', amount: 102000, notes: 'Monday personal care inventory check-in' },
  { date: '2026-11-24', category: 'Groceries & FMCG', amount: 107500, notes: 'Beverages & pantry bulk replenishment' },
  { date: '2026-11-25', category: 'Groceries & FMCG', amount: 12000, notes: 'Supplier highway transport delay — stockout risk' },
  { date: '2026-11-26', category: 'Home & Kitchen', amount: 111000, notes: 'Thursday small-appliance showroom restock' },
  { date: '2026-11-27', category: 'Electronics & Gadgets', amount: 116500, notes: 'Friday weekend-ready electronics restock' },
  { date: '2026-11-28', category: 'Groceries & FMCG', amount: 119000, notes: 'Saturday supermarket peak demand refill' },
  { date: '2026-11-29', category: 'Fashion & Apparel', amount: 240000, notes: 'Festive & wedding weekend surge — heavy apparel restock' },
  { date: '2026-11-30', category: 'Beauty & Personal Care', amount: 108000, notes: 'Month-end grooming & gift-set restock' },
  { date: '2026-12-01', category: 'Groceries & FMCG', amount: 110500, notes: 'December opening staples & snacks delivery' },
  { date: '2026-12-02', category: 'Home & Kitchen', amount: 109500, notes: 'Midweek dining & storage containers arrival' },
  { date: '2026-12-03', category: 'Electronics & Gadgets', amount: 115000, notes: 'Thursday smartwatches & audio restock' },
  { date: '2026-12-04', category: 'Fashion & Apparel', amount: 120500, notes: 'Friday winter jackets & footwear stock' },
  { date: '2026-12-05', category: 'Groceries & FMCG', amount: 122000, notes: 'Saturday weekend grocery replenishment' },
  { date: '2026-12-06', category: 'Beauty & Personal Care', amount: 111500, notes: 'Sunday holiday gift-box restock' },
  { date: '2026-12-07', category: 'Home & Kitchen', amount: 113000, notes: 'Monday festive dining & decor restock' },
  { date: '2026-12-08', category: 'Fashion & Apparel', amount: 117500, notes: 'Tuesday steady winter collection arrival' },
];

export function getSampleBusinessData(): RawRecord[] {
  return SAMPLE_SEEDS.map((seed, index) => {
    const parsed = parseNormalizedDate(seed.date)!;
    return {
      id: `sample-${index + 1}-${seed.date}`,
      date: parsed.date,
      timestamp: parsed.timestamp,
      category: seed.category,
      amount: seed.amount,
      notes: seed.notes,
      rawRowIndex: index + 2,
    };
  });
}

export function getSampleCsvString(): string {
  const header = 'Date,Department,Stock Value (INR),Notes';
  const rows = SAMPLE_SEEDS.map(
    (row) => `${row.date},"${row.category}",${row.amount},"${row.notes}"`
  );
  return [header, ...rows].join('\n');
}

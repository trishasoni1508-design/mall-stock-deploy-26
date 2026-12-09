import type { ProductInventoryRow } from '../types/data';

interface MallProductSeed {
  sku: string;
  productName: string;
  category: string;
  storeName: string;
  currentStock: number;
  dailySales: number;
  unitPrice: number;
  lastUpdated: string;
  notes: string;
}

const REFERENCE_DATE = '2026-12-09';

/**
 * 16 realistic Indian Mall SKU records across Fashion 👗, Electronics 📱, Beauty 💄, and Footwear 👟.
 * Includes Critical (<3 Days), Low Stock (<7 Days), Optimal, and Overstock / Dead-Stock Risk items.
 */
const MALL_PRODUCT_SEEDS: MallProductSeed[] = [
  // Fashion 👗
  {
    sku: 'FSH-101',
    productName: 'Festive Kurta & Winter Jacket Set',
    category: 'Fashion',
    storeName: 'Zara Atrium',
    currentStock: 26,
    dailySales: 13,
    unitPrice: 2800,
    lastUpdated: REFERENCE_DATE,
    notes: 'High wedding-season demand — urgent restock',
  },
  {
    sku: 'FSH-104',
    productName: 'Oversized Linen Resort Shirt',
    category: 'Fashion',
    storeName: 'H&M Ground Floor',
    currentStock: 45,
    dailySales: 9,
    unitPrice: 2299,
    lastUpdated: REFERENCE_DATE,
    notes: 'Steady weekend apparel velocity',
  },
  {
    sku: 'FSH-109',
    productName: 'Slim Fit Indigo Denim Jeans',
    category: 'Fashion',
    storeName: 'Levi’s Studio',
    currentStock: 180,
    dailySales: 12,
    unitPrice: 2699,
    lastUpdated: REFERENCE_DATE,
    notes: 'Optimal 15-day floor supply',
  },
  {
    sku: 'FSH-115',
    productName: 'Heavy Wool Trench Overcoat',
    category: 'Fashion',
    storeName: 'Mango Boutique',
    currentStock: 140,
    dailySales: 3,
    unitPrice: 5400,
    lastUpdated: REFERENCE_DATE,
    notes: 'Slow-moving winter luxury stock (46+ days cover)',
  },

  // Electronics 📱
  {
    sku: 'ELC-201',
    productName: 'Wireless ANC Earbuds Pro',
    category: 'Electronics',
    storeName: 'Croma 2nd Floor',
    currentStock: 22,
    dailySales: 11,
    unitPrice: 4499,
    lastUpdated: REFERENCE_DATE,
    notes: 'Mega-sale surge depleted display inventory',
  },
  {
    sku: 'ELC-207',
    productName: 'AMOLED Smartwatch Series 5',
    category: 'Electronics',
    storeName: 'Reliance Digital',
    currentStock: 40,
    dailySales: 8,
    unitPrice: 3999,
    lastUpdated: REFERENCE_DATE,
    notes: 'Strong gifting demand — low buffer',
  },
  {
    sku: 'ELC-212',
    productName: '65W GaN Fast Charger Duo',
    category: 'Electronics',
    storeName: 'Imagine Apple',
    currentStock: 196,
    dailySales: 14,
    unitPrice: 1899,
    lastUpdated: REFERENCE_DATE,
    notes: 'Healthy 14-day tech accessory buffer',
  },
  {
    sku: 'ELC-219',
    productName: '55-inch 4K QLED Smart TV',
    category: 'Electronics',
    storeName: 'Reliance Digital',
    currentStock: 72,
    dailySales: 2,
    unitPrice: 42000,
    lastUpdated: REFERENCE_DATE,
    notes: 'Bulk shipment tying up capital (36 days cover)',
  },

  // Beauty 💄
  {
    sku: 'BTY-302',
    productName: 'Hydrating Hyaluronic Glow Serum',
    category: 'Beauty',
    storeName: 'Nykaa Luxe',
    currentStock: 20,
    dailySales: 10,
    unitPrice: 1450,
    lastUpdated: REFERENCE_DATE,
    notes: 'Influencer promo spike — critical stockout risk',
  },
  {
    sku: 'BTY-306',
    productName: 'Matte Liquid Lipstick Festive Kit',
    category: 'Beauty',
    storeName: 'Sephora 1st Floor',
    currentStock: 55,
    dailySales: 11,
    unitPrice: 2850,
    lastUpdated: REFERENCE_DATE,
    notes: 'Fast-moving holiday gift counter SKU',
  },
  {
    sku: 'BTY-311',
    productName: 'Vitamin C Brightening Cream',
    category: 'Beauty',
    storeName: 'Forest Essentials',
    currentStock: 162,
    dailySales: 9,
    unitPrice: 1750,
    lastUpdated: REFERENCE_DATE,
    notes: 'Balanced 18-day skincare shelf stock',
  },
  {
    sku: 'BTY-318',
    productName: 'Artisan Oud Eau De Parfum',
    category: 'Beauty',
    storeName: 'Sephora 1st Floor',
    currentStock: 120,
    dailySales: 2,
    unitPrice: 4900,
    lastUpdated: REFERENCE_DATE,
    notes: 'Overstocked fragrance line (60 days cover)',
  },

  // Footwear 👟
  {
    sku: 'FTW-401',
    productName: 'Air Zoom Marathon Running Shoes',
    category: 'Footwear',
    storeName: 'Nike Flagship',
    currentStock: 135,
    dailySales: 9,
    unitPrice: 7495,
    lastUpdated: REFERENCE_DATE,
    notes: 'High-margin athletic bestseller — optimal stock',
  },
  {
    sku: 'FTW-405',
    productName: 'Formal Italian Leather Loafers',
    category: 'Footwear',
    storeName: 'Bata Ground Floor',
    currentStock: 36,
    dailySales: 6,
    unitPrice: 2499,
    lastUpdated: REFERENCE_DATE,
    notes: 'Office-wear demand climbing — low buffer',
  },
  {
    sku: 'FTW-410',
    productName: 'Classic Canvas Street Sneakers',
    category: 'Footwear',
    storeName: 'Puma Atrium',
    currentStock: 210,
    dailySales: 12,
    unitPrice: 3299,
    lastUpdated: REFERENCE_DATE,
    notes: 'Strong daily throughput with optimal buffer',
  },
  {
    sku: 'FTW-416',
    productName: 'Suede Chelsea Winter Boots',
    category: 'Footwear',
    storeName: 'Aldo 1st Floor',
    currentStock: 105,
    dailySales: 3,
    unitPrice: 5990,
    lastUpdated: REFERENCE_DATE,
    notes: 'Slow-moving premium boots (35 days cover)',
  },
];

export function getSampleMallInventoryData(): ProductInventoryRow[] {
  return MALL_PRODUCT_SEEDS.map((seed, index) => ({
    id: `mall-sku-${index + 1}-${seed.sku}`,
    sku: seed.sku,
    productName: seed.productName,
    category: seed.category,
    storeName: seed.storeName,
    currentStock: seed.currentStock,
    dailySales: seed.dailySales,
    unitPrice: seed.unitPrice,
    lastUpdated: seed.lastUpdated,
    notes: seed.notes,
    rawRowIndex: index + 2,
  }));
}

export function getSampleCsvString(): string {
  const header = 'SKU,Product,Category,Store_Name,Current_Stock,Daily_Sales,Unit_Price_INR,Last_Updated,Notes';
  const rows = MALL_PRODUCT_SEEDS.map(
    (row) =>
      `${row.sku},"${row.productName.replace(/"/g, '""')}","${row.category}","${row.storeName}",${row.currentStock},${row.dailySales},${row.unitPrice},${row.lastUpdated},"${row.notes}"`
  );
  return [header, ...rows].join('\n');
}

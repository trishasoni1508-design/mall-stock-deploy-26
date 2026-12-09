import type { CsvParseSummary, ProductInventoryRow } from '../types/data';
import { sanitizeText } from './sanitize';

const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_CSV_ROWS = 25000;

const PRODUCT_HEADER_CANDIDATES = ['product', 'productname', 'item', 'itemname', 'name', 'title'];
const SKU_HEADER_CANDIDATES = ['sku', 'code', 'productcode', 'id'];
const STOCK_HEADER_CANDIDATES = ['currentstock', 'stock', 'onhand', 'inventory', 'quantity', 'qty', 'units'];
const VELOCITY_HEADER_CANDIDATES = ['dailysales', 'salesperday', 'velocity', 'dailyburn', 'demand', 'soldperday'];
const COST_HEADER_CANDIDATES = ['unitcost', 'cost', 'costprice', 'cogs', 'buyprice'];
const PRICE_HEADER_CANDIDATES = ['unitprice', 'sellingprice', 'price', 'rate', 'mrp', 'amount', 'value'];
const REORDER_HEADER_CANDIDATES = ['reorderlevel', 'reorderpoint', 'minstock', 'safetystock'];
const CATEGORY_HEADER_CANDIDATES = ['category', 'department', 'segment', 'type', 'group', 'aisle'];
const DATE_HEADER_CANDIDATES = ['lastupdated', 'date', 'updatedat', 'day', 'timestamp'];
const STORE_HEADER_CANDIDATES = ['storename', 'store', 'branch', 'outlet'];
const SUPPLIER_HEADER_CANDIDATES = ['supplier', 'vendor', 'distributor'];
const NOTES_HEADER_CANDIDATES = ['notes', 'note', 'description', 'desc', 'remarks'];

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

function buildValidDate(year: number, month: number, day: number): { date: string; timestamp: number } | null {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const timestamp = Date.UTC(year, month - 1, day);
  const check = new Date(timestamp);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return {
    date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    timestamp,
  };
}

export function parseNormalizedDate(rawValue: string): { date: string; timestamp: number } | null {
  const cleaned = sanitizeText(rawValue, 64).replace(/^="?([^"]*)"?$/, '$1');
  if (!cleaned) return null;

  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    return buildValidDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const slashMatch = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    let year = Number(slashMatch[3]);
    if (year < 100) year += 2000;
    if (first > 12 && second <= 12) {
      return buildValidDate(year, second, first);
    }
    return buildValidDate(year, first, second);
  }

  const namedMatch = cleaned.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[a-z]*[-\s,]?\s*(\d{4})$/);
  if (namedMatch) {
    const month = MONTHS[namedMatch[2].toLowerCase()];
    if (month) {
      return buildValidDate(Number(namedMatch[3]), month, Number(namedMatch[1]));
    }
  }

  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    return buildValidDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate());
  }

  return null;
}

export function parseNumericAmount(rawValue: string): number | null {
  const cleaned = sanitizeText(rawValue, 64);
  if (!cleaned) return null;

  const isParenthesesNegative = /^\(.*\)$/.test(cleaned);
  const normalized = cleaned.replace(/^\((.*)\)$/, '$1').replace(/[₹$€£¥,\s]/g, '');

  if (!/^[+-]?\d*(?:\.\d+)?$/.test(normalized) || normalized === '' || normalized === '+' || normalized === '-') {
    return null;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  return isParenthesesNegative ? -Math.abs(parsed) : parsed;
}

function detectDelimiter(headerLine: string): string {
  const candidates = [',', ';', '\t'];
  let best = ',';
  let bestCount = -1;
  for (const delim of candidates) {
    const count = headerLine.split(delim).length - 1;
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return best;
}

export function tokenizeCsv(csvText: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  const content = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];
    const nextChar = content[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      currentRow.push(currentField);
      currentField = '';
    } else if (char === '\r' && nextChar === '\n') {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim() !== '')) rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (char === '\n' || char === '\r') {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim() !== '')) rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  currentRow.push(currentField);
  if (currentRow.some((cell) => cell.trim() !== '')) rows.push(currentRow);
  return rows;
}

function findColumnIndex(headers: string[], candidates: string[], excludeIndices: number[] = []): number {
  const normalizedHeaders = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));

  for (const candidate of candidates) {
    const exactIdx = normalizedHeaders.findIndex(
      (h, idx) => h === candidate && !excludeIndices.includes(idx)
    );
    if (exactIdx !== -1) return exactIdx;
  }

  for (const candidate of candidates) {
    const partialIdx = normalizedHeaders.findIndex(
      (h, idx) => h.includes(candidate) && !excludeIndices.includes(idx)
    );
    if (partialIdx !== -1) return partialIdx;
  }

  return -1;
}

/**
 * Parses either a Product Inventory CSV (Product, Current Stock, Daily Sales, Unit Cost/Price)
 * or a Date + Department/Category + Amount CSV into sanitized ProductInventoryRow items.
 */
export function parseCsvData(csvText: string): CsvParseSummary {
  if (!csvText || !csvText.trim()) {
    throw new Error('The uploaded CSV file is empty.');
  }

  const byteSize = new TextEncoder().encode(csvText).length;
  if (byteSize > MAX_CSV_BYTES) {
    throw new Error('CSV file exceeds the 5 MB client-side limit. Please upload a smaller file.');
  }

  const firstLineEnd = csvText.search(/\r?\n/);
  const firstLine = firstLineEnd === -1 ? csvText : csvText.slice(0, firstLineEnd);
  const delimiter = detectDelimiter(firstLine);
  const rows = tokenizeCsv(csvText, delimiter);

  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  if (rows.length - 1 > MAX_CSV_ROWS) {
    throw new Error(`CSV has too many rows (${rows.length - 1}). Maximum supported is ${MAX_CSV_ROWS}.`);
  }

  const headers = rows[0].map((h, idx) => sanitizeText(h, 60) || `Column ${idx + 1}`);
  const dataRows = rows.slice(1);

  const productIdx = findColumnIndex(headers, PRODUCT_HEADER_CANDIDATES);
  const skuIdx = findColumnIndex(headers, SKU_HEADER_CANDIDATES);
  const stockIdx = findColumnIndex(headers, STOCK_HEADER_CANDIDATES);
  const velocityIdx = findColumnIndex(headers, VELOCITY_HEADER_CANDIDATES);
  const costIdx = findColumnIndex(headers, COST_HEADER_CANDIDATES);
  const priceIdx = findColumnIndex(
    headers,
    PRICE_HEADER_CANDIDATES,
    costIdx !== -1 ? [costIdx] : []
  );
  const reorderIdx = findColumnIndex(headers, REORDER_HEADER_CANDIDATES);
  const categoryIdx = findColumnIndex(headers, CATEGORY_HEADER_CANDIDATES);
  const dateIdx = findColumnIndex(headers, DATE_HEADER_CANDIDATES);
  const storeIdx = findColumnIndex(headers, STORE_HEADER_CANDIDATES);
  const supplierIdx = findColumnIndex(headers, SUPPLIER_HEADER_CANDIDATES);
  const notesIdx = findColumnIndex(headers, NOTES_HEADER_CANDIDATES);

  const warnings: string[] = [];
  let skippedRows = 0;

  if (stockIdx !== -1 && velocityIdx !== -1) {
    const products: ProductInventoryRow[] = [];

    dataRows.forEach((cells, idx) => {
      const currentStock = parseNumericAmount(cells[stockIdx] ?? '');
      const dailySales = parseNumericAmount(cells[velocityIdx] ?? '');
      if (currentStock === null || dailySales === null) {
        skippedRows += 1;
        return;
      }

      const rawPrice = priceIdx !== -1 ? parseNumericAmount(cells[priceIdx] ?? '') : null;
      const unitPrice = rawPrice !== null && rawPrice >= 0 ? rawPrice : 100;
      const rawCost = costIdx !== -1 ? parseNumericAmount(cells[costIdx] ?? '') : null;
      const unitCost =
        rawCost !== null && rawCost >= 0 ? rawCost : Math.round(unitPrice * 0.72);
      const rawReorder = reorderIdx !== -1 ? parseNumericAmount(cells[reorderIdx] ?? '') : null;
      const reorderLevel =
        rawReorder !== null && rawReorder >= 0
          ? rawReorder
          : Math.max(1, Math.round(dailySales * 7));

      const productName =
        (productIdx !== -1 ? sanitizeText(cells[productIdx], 90) : '') ||
        `Mall Product #${idx + 1}`;
      const category =
        (categoryIdx !== -1 ? sanitizeText(cells[categoryIdx], 60) : '') || 'General Retail';
      const sku =
        (skuIdx !== -1 ? sanitizeText(cells[skuIdx], 32) : '') || `SKU-${101 + idx}`;
      const parsedDate = dateIdx !== -1 ? parseNormalizedDate(cells[dateIdx] ?? '') : null;
      const storeName =
        (storeIdx !== -1 ? sanitizeText(cells[storeIdx], 60) : '') || `${category} Store`;
      const supplierLabel = supplierIdx !== -1 ? sanitizeText(cells[supplierIdx], 60) : '';
      const explicitNotes = notesIdx !== -1 ? sanitizeText(cells[notesIdx], 140) : '';
      const extraContext = [
        storeIdx !== -1 && storeName ? `Store: ${storeName}` : '',
        supplierLabel ? `Supplier: ${supplierLabel}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      const notes = explicitNotes || extraContext || `${category} inventory`;

      products.push({
        id: `csv-sku-${idx + 1}`,
        sku,
        productName,
        category,
        storeName,
        currentStock: Math.max(0, currentStock),
        dailySales: Math.max(0, dailySales),
        unitCost,
        unitPrice,
        reorderLevel,
        lastUpdated: parsedDate?.date ?? '2026-12-09',
        notes,
        rawRowIndex: idx + 2,
      });
    });

    if (products.length === 0) {
      throw new Error('No valid product inventory rows were found in the CSV.');
    }
    if (priceIdx === -1) {
      warnings.push('No Selling Price column found — defaulted unit price to ₹100 per unit.');
    }
    if (skippedRows > 0) {
      warnings.push(`Skipped ${skippedRows} row${skippedRows === 1 ? '' : 's'} with invalid numbers.`);
    }

    return { products, warnings, mode: 'inventory', skippedRows };
  }

  if (dateIdx !== -1 && priceIdx !== -1) {
    const grouped = new Map<string, { amounts: number[]; latestDate: string }>();

    dataRows.forEach((cells) => {
      const parsedDate = parseNormalizedDate(cells[dateIdx] ?? '');
      const amount = parseNumericAmount(cells[priceIdx] ?? '');
      if (!parsedDate || amount === null) {
        skippedRows += 1;
        return;
      }
      const dept =
        (categoryIdx !== -1 ? sanitizeText(cells[categoryIdx], 60) : '') ||
        (productIdx !== -1 ? sanitizeText(cells[productIdx], 60) : '') ||
        'Mall Stock Pool';

      const entry = grouped.get(dept) ?? { amounts: [], latestDate: parsedDate.date };
      entry.amounts.push(Math.abs(amount));
      if (parsedDate.date > entry.latestDate) entry.latestDate = parsedDate.date;
      grouped.set(dept, entry);
    });

    if (grouped.size === 0) {
      throw new Error('Could not find valid Date and Amount/Stock rows in the CSV.');
    }

    const products: ProductInventoryRow[] = Array.from(grouped.entries()).map(([dept, info], idx) => {
      const latestAmount = info.amounts[info.amounts.length - 1] ?? 10000;
      const avgDailySpend =
        info.amounts.reduce((s, v) => s + v, 0) / Math.max(1, info.amounts.length);
      const unitPrice = 500;
      const unitCost = 360;
      const currentStock = Math.max(1, Math.round(latestAmount / unitPrice));
      const dailySales = Math.max(1, Math.round((avgDailySpend / unitPrice) * 0.12));

      return {
        id: `csv-dept-${idx + 1}`,
        sku: `DEPT-${101 + idx}`,
        productName: `${dept} Stock Pool`,
        category: dept,
        storeName: `${dept} Store`,
        currentStock,
        dailySales,
        unitCost,
        unitPrice,
        reorderLevel: Math.max(1, dailySales * 7),
        lastUpdated: info.latestDate,
        notes: `Derived from ${info.amounts.length} daily CSV entries`,
        rawRowIndex: idx + 2,
      };
    });

    warnings.push(
      'Detected a time-series CSV (Date + Amount) — grouped departments into live stock pools for stockout & 14-day reorder forecasting.'
    );
    return { products, warnings, mode: 'timeseries', skippedRows };
  }

  throw new Error(
    'Could not detect inventory columns. Include headers like "Product", "Category", "Current_Stock", "Daily_Sales", and "Unit_Price_INR" (or Date + Amount).'
  );
}

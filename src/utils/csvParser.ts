import type { CsvParseSummary, RawRecord } from '../types/data';
import { sanitizeText } from './sanitize';

const MAX_CSV_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
const MAX_CSV_ROWS = 25000;

const DATE_HEADER_CANDIDATES = [
  'date',
  'day',
  'timestamp',
  'time',
  'period',
  'created_at',
  'createdat',
  'order_date',
  'transaction_date',
];

const AMOUNT_HEADER_CANDIDATES = [
  'amount',
  'value',
  'revenue',
  'sales',
  'total',
  'net',
  'profit',
  'price',
  'cost',
  'expense',
  'metric',
  'spend',
];

const CATEGORY_HEADER_CANDIDATES = [
  'category',
  'type',
  'segment',
  'department',
  'channel',
  'product',
  'group',
  'source',
  'label',
];

const NOTES_HEADER_CANDIDATES = [
  'notes',
  'note',
  'description',
  'desc',
  'memo',
  'details',
  'item',
  'title',
];

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

/**
 * Parses a date string into a timezone-safe YYYY-MM-DD key and UTC midnight timestamp.
 */
export function parseNormalizedDate(rawValue: string): { date: string; timestamp: number } | null {
  const cleaned = sanitizeText(rawValue, 64);
  if (!cleaned) return null;

  // 1. YYYY-MM-DD or YYYY/MM/DD (with optional time suffix)
  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return buildValidDate(year, month, day);
  }

  // 2. MM/DD/YYYY or DD/MM/YYYY (prefers MM/DD/YYYY unless first > 12)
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

  // 3. DD-MMM-YYYY (e.g., 14-Nov-2026)
  const namedMatch = cleaned.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[a-z]*[-\s,]?\s*(\d{4})$/);
  if (namedMatch) {
    const day = Number(namedMatch[1]);
    const month = MONTHS[namedMatch[2].toLowerCase()];
    const year = Number(namedMatch[3]);
    if (month) {
      return buildValidDate(year, month, day);
    }
  }

  // 4. Fallback native Date parsing for RFC/ISO strings
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    return buildValidDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate());
  }

  return null;
}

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
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return { date: `${year}-${mm}-${dd}`, timestamp };
}

/**
 * Parses currency or numeric strings (e.g. "$1,250.50", "($420.00)", "-350") into numbers.
 */
export function parseNumericAmount(rawValue: string): number | null {
  const cleaned = sanitizeText(rawValue, 64);
  if (!cleaned) return null;

  const isParenthesesNegative = /^\(.*\)$/.test(cleaned);
  const normalized = cleaned
    .replace(/^\((.*)\)$/, '$1')
    .replace(/[$€£¥₹,\s]/g, '');

  if (!/^[+-]?\d*(?:\.\d+)?$/.test(normalized) || normalized === '' || normalized === '+' || normalized === '-') {
    return null;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  return isParenthesesNegative ? -Math.abs(parsed) : parsed;
}

function detectDelimiter(headerLine: string): string {
  const candidates = [',', ';', '\t'];
  let bestDelimiter = ',';
  let bestCount = -1;

  for (const delim of candidates) {
    const count = headerLine.split(delim).length - 1;
    if (count > bestCount) {
      bestCount = count;
      bestDelimiter = delim;
    }
  }
  return bestDelimiter;
}

/**
 * Parses CSV text into rows of string cells, handling quoted fields and escaped quotes.
 */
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
      if (currentRow.some((cell) => cell.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (char === '\n' || char === '\r') {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  currentRow.push(currentField);
  if (currentRow.some((cell) => cell.trim() !== '')) {
    rows.push(currentRow);
  }

  return rows;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalizedHeaders = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ''));

  for (const candidate of candidates) {
    const exactIndex = normalizedHeaders.indexOf(candidate.replace(/_/g, ''));
    if (exactIndex !== -1) return exactIndex;

    const exactRawIndex = headers.findIndex((h) => h.toLowerCase().trim() === candidate);
    if (exactRawIndex !== -1) return exactRawIndex;
  }

  for (const candidate of candidates) {
    const partialIndex = normalizedHeaders.findIndex((h) => h.includes(candidate.replace(/_/g, '')));
    if (partialIndex !== -1) return partialIndex;
  }

  return -1;
}

/**
 * Parses and validates an uploaded CSV string into sanitized RawRecord items.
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

  const rawHeaders = rows[0].map((h, idx) => sanitizeText(h, 60) || `Column ${idx + 1}`);
  const dataRows = rows.slice(1);

  let dateIdx = findColumnIndex(rawHeaders, DATE_HEADER_CANDIDATES);
  let amountIdx = findColumnIndex(rawHeaders, AMOUNT_HEADER_CANDIDATES);
  const categoryIdx = findColumnIndex(rawHeaders, CATEGORY_HEADER_CANDIDATES);
  const notesIdx = findColumnIndex(rawHeaders, NOTES_HEADER_CANDIDATES);

  // Heuristic fallback if headers use non-standard names
  if (dateIdx === -1) {
    dateIdx = rawHeaders.findIndex((_, colIdx) => {
      const sample = dataRows.slice(0, 5).map((r) => parseNormalizedDate(r[colIdx] ?? ''));
      return sample.filter(Boolean).length >= Math.min(2, dataRows.length);
    });
  }

  if (amountIdx === -1) {
    amountIdx = rawHeaders.findIndex((_, colIdx) => {
      if (colIdx === dateIdx) return false;
      const sample = dataRows.slice(0, 5).map((r) => parseNumericAmount(r[colIdx] ?? ''));
      return sample.filter((v) => v !== null).length >= Math.min(2, dataRows.length);
    });
  }

  if (dateIdx === -1 || amountIdx === -1) {
    throw new Error(
      'Could not detect required Date and Amount/Value columns. Include headers like "Date", "Category", and "Amount".'
    );
  }

  const warnings: string[] = [];
  const records: RawRecord[] = [];
  let skippedRows = 0;

  if (categoryIdx === -1) {
    warnings.push('No Category column detected — rows were grouped under "General".');
  }

  dataRows.forEach((cells, idx) => {
    const parsedDate = parseNormalizedDate(cells[dateIdx] ?? '');
    const parsedAmount = parseNumericAmount(cells[amountIdx] ?? '');

    if (!parsedDate || parsedAmount === null) {
      skippedRows += 1;
      return;
    }

    const rawCategory = categoryIdx !== -1 ? sanitizeText(cells[categoryIdx], 60) : '';
    const rawNotes = notesIdx !== -1 ? sanitizeText(cells[notesIdx], 140) : '';

    records.push({
      id: `row-${idx + 1}-${parsedDate.date}`,
      date: parsedDate.date,
      timestamp: parsedDate.timestamp,
      category: rawCategory || 'General',
      amount: parsedAmount,
      notes: rawNotes || `${rawCategory || 'Entry'} activity`,
      rawRowIndex: idx + 2,
    });
  });

  if (records.length === 0) {
    throw new Error('No valid data rows could be parsed. Check that dates and numeric amounts are formatted properly.');
  }

  if (skippedRows > 0) {
    warnings.push(`Skipped ${skippedRows} row${skippedRows === 1 ? '' : 's'} with missing or invalid date/amount values.`);
  }

  // Sort chronologically for deterministic time-series charts and trend analysis
  records.sort((a, b) => a.timestamp - b.timestamp || a.rawRowIndex - b.rawRowIndex);

  return {
    records,
    warnings,
    detectedColumns: {
      dateColumn: rawHeaders[dateIdx],
      categoryColumn: categoryIdx !== -1 ? rawHeaders[categoryIdx] : null,
      amountColumn: rawHeaders[amountIdx],
      notesColumn: notesIdx !== -1 ? rawHeaders[notesIdx] : null,
    },
    skippedRows,
  };
}

/**
 * Input & output sanitization helpers to protect against XSS,
 * control-character injection, and CSV formula injection.
 */

const CONTROL_CHAR_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const HTML_TAG_REGEX = /<[^>]*>/g;
const DANGEROUS_PROTOCOLS_REGEX = /(?:javascript|data|vbscript):/gi;
const CSV_FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Sanitizes untrusted CSV text fields into safe plain text suitable for display.
 * Strips ASCII control characters, HTML tags, and script URI schemes.
 */
export function sanitizeText(value: unknown, maxLength = 200): string {
  if (value === null || value === undefined) {
    return '';
  }

  const raw = String(value);
  const cleaned = raw
    .replace(CONTROL_CHAR_REGEX, '')
    .replace(HTML_TAG_REGEX, '')
    .replace(DANGEROUS_PROTOCOLS_REGEX, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, maxLength - 1)}…`;
}

/**
 * Prevents CSV formula injection (CWE-1236) when exporting reports opened in
 * Excel, Google Sheets, or LibreOffice Calc.
 */
export function neutralizeCsvFormula(value: string): string {
  const trimmed = value.trim();
  const isPlainNegativeNumber = /^-\d+(?:\.\d+)?$/.test(trimmed);
  if (!isPlainNegativeNumber && CSV_FORMULA_PREFIX_REGEX.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

/**
 * Formats a strictly validated YYYY-MM-DD date as ="YYYY-MM-DD" so Excel
 * preserves it as a literal text string and never displays #####.
 */
export function formatExcelTextDate(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '="N/A"';
  }
  const cleaned = sanitizeText(isoDate, 20);
  if (!ISO_DATE_REGEX.test(cleaned)) {
    return escapeCsvCell(cleaned);
  }
  return `="${cleaned}"`;
}

/**
 * Formats and escapes a single cell for safe RFC-4180 CSV export.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '""';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }
  const safeText = neutralizeCsvFormula(sanitizeText(value, 500));
  const escapedQuotes = safeText.replace(/"/g, '""');
  return `"${escapedQuotes}"`;
}

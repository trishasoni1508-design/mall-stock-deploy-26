import { describe, expect, it } from 'vitest';
import { parseCsvData, parseNumericAmount } from '../csvParser';
import { escapeCsvCell, formatExcelTextDate, sanitizeText } from '../sanitize';
import { getSampleCsvString } from '../sampleData';

describe('csvParser, Excel date formatting, and XSS/CSV sanitization', () => {
  it('parses Store_Name, Product_Name, Current_Stock, Daily_Sales, Unit_Price_INR mall CSVs', () => {
    const csv = [
      'Store_Name,Floor,Category,Product_Name,SKU,Current_Stock,Reorder_Level,Daily_Sales,Unit_Price_INR,Supplier',
      'Zara,Ground Floor,Apparel,Oversized Linen Shirt,ZAR-101,14,25,8,2990,Inditex India',
      'Croma,Second Floor,Electronics,Wireless Noise-Cancelling Earbuds,CRM-309,6,15,5,4499,Infiniti Retail',
    ].join('\n');

    const parsed = parseCsvData(csv);
    expect(parsed.mode).toBe('inventory');
    expect(parsed.products).toHaveLength(2);
    expect(parsed.products[0].productName).toBe('Oversized Linen Shirt');
    expect(parsed.products[0].storeName).toBe('Zara');
    expect(parsed.products[0].unitPrice).toBe(2990);
    expect(parsed.products[1].currentStock).toBe(6);
  });

  it('round-trips the built-in 16-SKU sample CSV cleanly', () => {
    const csv = getSampleCsvString();
    const parsed = parseCsvData(csv);
    expect(parsed.mode).toBe('inventory');
    expect(parsed.products).toHaveLength(16);
  });

  it('supports fallback Date + Department + Amount time-series CSVs', () => {
    const csv = [
      'Date,Department,Amount',
      '2026-12-01,Fashion,95000',
      '2026-12-02,Fashion,105000',
    ].join('\n');

    const parsed = parseCsvData(csv);
    expect(parsed.mode).toBe('timeseries');
    expect(parsed.products).toHaveLength(1);
    expect(parsed.products[0].category).toBe('Fashion');
  });

  it('wraps YYYY-MM-DD dates as ="YYYY-MM-DD" so Excel never shows #####', () => {
    expect(formatExcelTextDate('2026-12-11')).toBe('="2026-12-11"');
    expect(formatExcelTextDate('=CMD()')).toBe(`"'=CMD()"`);
  });

  it('sanitizes XSS payloads and neutralizes CSV formula injection', () => {
    const dirty = '<script>alert("xss")</script>Fashion\x00';
    expect(sanitizeText(dirty)).toBe('alert("xss")Fashion');

    const formula = '=CMD("calc")';
    expect(escapeCsvCell(formula)).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('-450.25')).toBe(`"-450.25"`);
    expect(parseNumericAmount('(₹1,050.25)')).toBe(-1050.25);
  });
});

import { describe, expect, it } from 'vitest';
import { parseCsvData, parseNumericAmount } from '../csvParser';
import { escapeCsvCell, formatExcelTextDate, sanitizeText } from '../sanitize';
import { getSampleCsvString } from '../sampleData';

describe('csvParser, Excel date formatting, and XSS/CSV sanitization', () => {
  it('parses Store_Name, Product_Name, Current_Stock, Daily_Sales, Unit_Cost_INR, Unit_Price_INR', () => {
    const csv = [
      'Store_Name,Category,Product_Name,SKU,Current_Stock,Reorder_Level,Daily_Sales,Unit_Cost_INR,Unit_Price_INR',
      'Zara,Fashion,Oversized Linen Shirt,ZAR-101,14,25,8,1800,2990',
      'Bosch,DIY & Hardware,Cordless Drill,DIY-501,16,56,8,3450,4990',
    ].join('\n');

    const parsed = parseCsvData(csv);
    expect(parsed.mode).toBe('inventory');
    expect(parsed.products).toHaveLength(2);
    expect(parsed.products[0].unitCost).toBe(1800);
    expect(parsed.products[0].unitPrice).toBe(2990);
    expect(parsed.products[1].category).toBe('DIY & Hardware');
  });

  it('defaults Unit_Cost safely when CSV only includes Unit_Price_INR', () => {
    const csv = [
      'Store_Name,Category,Product_Name,SKU,Current_Stock,Daily_Sales,Unit_Price_INR',
      'Croma,Electronics,ANC Earbuds,CRM-309,6,5,4499',
    ].join('\n');

    const parsed = parseCsvData(csv);
    expect(parsed.products[0].unitPrice).toBe(4499);
    expect(parsed.products[0].unitCost).toBe(Math.round(4499 * 0.72));
  });

  it('round-trips the built-in 32-SKU 8-store sample CSV cleanly', () => {
    const csv = getSampleCsvString();
    const parsed = parseCsvData(csv);
    expect(parsed.mode).toBe('inventory');
    expect(parsed.products).toHaveLength(32);
  });

  it('wraps YYYY-MM-DD dates as ="YYYY-MM-DD" so Excel never shows #####', () => {
    expect(formatExcelTextDate('2026-12-11')).toBe('="2026-12-11"');
    expect(formatExcelTextDate('=CMD()')).toBe(`"'=CMD()"`);
  });

  it('sanitizes XSS payloads and neutralizes CSV formula injection', () => {
    const dirty = '<script>alert("xss")</script>DIY & Hardware\x00';
    expect(sanitizeText(dirty)).toBe('alert("xss")DIY & Hardware');

    const formula = '=CMD("calc")';
    expect(escapeCsvCell(formula)).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('-450.25')).toBe(`"-450.25"`);
    expect(parseNumericAmount('(₹1,050.25)')).toBe(-1050.25);
  });
});

import { describe, expect, it } from 'vitest';
import { parseCsvData, parseNumericAmount } from '../csvParser';
import { escapeCsvCell, sanitizeText } from '../sanitize';
import { getSampleCsvString } from '../sampleData';

describe('csvParser and sanitization security', () => {
  it('parses standard CSV with ₹ currency symbols and quoted departments', () => {
    const csv = [
      'Date,Department,Stock Value (INR),Notes',
      '2026-11-01,"Groceries & FMCG","₹1,45,000","Morning staples restock"',
      '2026-11-02,"Electronics & Gadgets","₹2,85,000","Weekend Mega Sale restock"',
    ].join('\n');

    const result = parseCsvData(csv);
    expect(result.records).toHaveLength(2);
    expect(result.records[0].amount).toBe(145000);
    expect(result.records[1].amount).toBe(285000);
    expect(result.records[0].category).toBe('Groceries & FMCG');
  });

  it('round-trips the built-in sample mall CSV cleanly', () => {
    const csv = getSampleCsvString();
    const parsed = parseCsvData(csv);
    expect(parsed.records).toHaveLength(30);
    expect(parsed.detectedColumns.categoryColumn).toBe('Department');
  });

  it('sanitizes XSS payloads and neutralizes CSV formula injection', () => {
    const dirty = '<script>alert("xss")</script>Groceries & FMCG\x00';
    expect(sanitizeText(dirty)).toBe('alert("xss")Groceries & FMCG');

    const formula = '=CMD("calc")';
    expect(escapeCsvCell(formula)).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('-450.25')).toBe(`"-450.25"`);
  });

  it('parses accounting parentheses and rejects non-numeric strings', () => {
    expect(parseNumericAmount('(₹1,050.25)')).toBe(-1050.25);
    expect(parseNumericAmount('N/A')).toBeNull();
  });
});

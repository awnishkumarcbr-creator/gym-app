import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonthsClamped,
  diffDays,
  formatDate,
  formatINR,
  isValidDateString,
  roundMoney,
  todayIST,
} from '@/lib/date';

describe('IST date helpers', () => {
  it('uses Asia/Kolkata for todayIST around midnight', () => {
    expect(todayIST(new Date('2026-12-20T18:29:59Z'))).toBe('2026-12-20'); // 23:59:59 IST
    expect(todayIST(new Date('2026-12-20T18:30:00Z'))).toBe('2026-12-21'); // 00:00:00 IST
  });

  it('validates real calendar dates only', () => {
    expect(isValidDateString('2026-12-20')).toBe(true);
    expect(isValidDateString('2028-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('20-12-2026')).toBe(false);
    expect(isValidDateString('')).toBe(false);
    expect(isValidDateString(null)).toBe(false);
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-20', 2)).toBe('2026-12-22');
  });

  it('adds months with end-of-month clamping like Postgres', () => {
    expect(addMonthsClamped('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonthsClamped('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonthsClamped('2026-03-31', 1)).toBe('2026-04-30');
    expect(addMonthsClamped('2026-12-15', 3)).toBe('2027-03-15');
    expect(addMonthsClamped('2026-12-31', 12)).toBe('2027-12-31');
    expect(addMonthsClamped('2026-01-15', 12)).toBe('2027-01-15');
  });

  it('computes signed day differences', () => {
    expect(diffDays('2026-12-20', '2026-12-25')).toBe(5);
    expect(diffDays('2026-12-20', '2026-12-20')).toBe(0);
    expect(diffDays('2026-12-20', '2026-12-19')).toBe(-1);
    expect(diffDays('2026-12-31', '2027-01-01')).toBe(1);
  });

  it('formats money in Indian grouping', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(1000)).toBe('₹1,000');
    expect(formatINR(120000)).toBe('₹1,20,000');
    expect(formatINR(99.5)).toBe('₹99.50');
    expect(formatINR(-450)).toBe('-₹450');
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });

  it('formats date without timezone shifting', () => {
    expect(formatDate('2026-12-20', 'en')).toContain('2026');
    expect(formatDate('2026-12-20', 'en')).toContain('20');
    expect(formatDate(null, 'en')).toBe('—');
  });
});

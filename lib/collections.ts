/**
 * Pure helpers for the Collections report (IST calendar dates).
 * Excludes voided payments; includes payments from inactive members.
 */

import { addDays, roundMoney } from './date';
import type { CollectionPaymentRow, PaymentMode } from './types';

export type DateRangePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'custom';

export function getPresetRange(preset: Exclude<DateRangePreset, 'custom'>, today: string): {
  from: string;
  to: string;
} {
  const [year, month, day] = today.split('-').map(Number);

  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case 'yesterday': {
      const y = addDays(today, -1);
      return { from: y, to: y };
    }
    case 'this_week': {
      // Monday-start week in IST.
      const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
      const diffToMonday = (weekday + 6) % 7;
      return { from: addDays(today, -diffToMonday), to: today };
    }
    case 'this_month': {
      const first = `${year}-${String(month).padStart(2, '0')}-01`;
      return { from: first, to: today };
    }
    case 'last_month': {
      const prevYear = month === 1 ? year - 1 : year;
      const prevMonth = month === 1 ? 12 : month - 1;
      const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
      return {
        from: `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`,
        to: `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
      };
    }
  }
}

export type CollectionsSummary = {
  total: number;
  count: number;
  byMode: Record<PaymentMode, { total: number; count: number }>;
  byDay: { date: string; total: number; count: number }[];
};

export function summarizeCollections(rows: CollectionPaymentRow[]): CollectionsSummary {
  const byMode: Record<PaymentMode, { total: number; count: number }> = {
    cash: { total: 0, count: 0 },
    upi: { total: 0, count: 0 },
    card: { total: 0, count: 0 },
  };
  const dayMap = new Map<string, { total: number; count: number }>();
  let total = 0;

  for (const row of rows) {
    total = roundMoney(total + row.amount);
    byMode[row.mode].total = roundMoney(byMode[row.mode].total + row.amount);
    byMode[row.mode].count += 1;

    const existing = dayMap.get(row.paid_on) ?? { total: 0, count: 0 };
    existing.total = roundMoney(existing.total + row.amount);
    existing.count += 1;
    dayMap.set(row.paid_on, existing);
  }

  const byDay = Array.from(dayMap.entries())
    .map(([date, info]) => ({ date, total: info.total, count: info.count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return { total, count: rows.length, byMode, byDay };
}

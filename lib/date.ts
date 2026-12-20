/**
 * Date, money and IST helpers shared by server code, client code and scripts.
 * All "today" values are calendar dates (YYYY-MM-DD) in Asia/Kolkata.
 */

import type { Lang } from './types';

export const IST_TIME_ZONE = 'Asia/Kolkata';
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** True when value is a real calendar date in YYYY-MM-DD form (e.g. rejects 2026-02-30). */
export function isValidDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function utcMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcDate(date: Date): string {
  const y = String(date.getUTCFullYear()).padStart(4, '0');
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Today's calendar date in India (IST), regardless of the server's own timezone. */
export function todayIST(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Add calendar days to a YYYY-MM-DD date. */
export function addDays(dateStr: string, days: number): string {
  return fromUtcDate(new Date(utcMs(dateStr) + days * MS_PER_DAY));
}

/**
 * Add calendar months the same way Postgres `date + interval 'N months'` does:
 * the day is clamped to the last day of the target month (31 Jan + 1 month = 28/29 Feb).
 */
export function addMonthsClamped(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetIndex = m - 1 + months;
  const targetYear = y + Math.floor(targetIndex / 12);
  const targetMonth = ((targetIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return fromUtcDate(new Date(Date.UTC(targetYear, targetMonth, Math.min(d, lastDay))));
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function diffDays(from: string, to: string): number {
  return Math.round((utcMs(to) - utcMs(from)) / MS_PER_DAY);
}

/** Round to paise to avoid floating point noise in totals. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** ₹1,20,000 style Indian formatting; paise are shown only when needed. */
export function formatINR(value: number): string {
  const amount = roundMoney(Number.isFinite(value) ? value : 0);
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const text = abs.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${sign}₹${text}`;
}

/** Display a calendar date (no timezone shift) in the selected language. */
export function formatDate(dateStr: string | null | undefined, lang: Lang): string {
  if (!dateStr) return '—';
  const date = dateStr.length > 10 ? dateStr.slice(0, 10) : dateStr;
  if (!isValidDateString(date)) return '—';
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(utcMs(date)));
}

/** Display a timestamp in IST, e.g. "20 Dec 2026, 9:04 am". */
export function formatDateTimeIST(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: IST_TIME_ZONE,
  }).format(date);
}

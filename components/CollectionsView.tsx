'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';
import { BarChart3, Download, IndianRupee, Info, Receipt } from 'lucide-react';
import { getPresetRange, summarizeCollections, type DateRangePreset } from '@/lib/collections';
import { formatDate, formatINR } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import type { CollectionPaymentRow } from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { AccentBadge } from './StatusBadge';

export function CollectionsView({
  rows,
  from,
  to,
  today,
}: {
  rows: CollectionPaymentRow[];
  from: string;
  to: string;
  today: string;
}) {
  const { lang, t } = useLanguage();
  const tx = getExtraMessages(lang).collections;
  const router = useRouter();

  const [fromInput, setFromInput] = useState(from);
  const [toInput, setToInput] = useState(to);

  const summary = useMemo(() => summarizeCollections(rows), [rows]);
  const maxDayTotal = useMemo(
    () => Math.max(1, ...summary.byDay.map((d) => d.total)),
    [summary.byDay],
  );

  function goToRange(nextFrom: string, nextTo: string) {
    setFromInput(nextFrom);
    setToInput(nextTo);
    router.push(`/admin/collections?from=${encodeURIComponent(nextFrom)}&to=${encodeURIComponent(nextTo)}`);
  }

  function handlePreset(preset: Exclude<DateRangePreset, 'custom'>) {
    const range = getPresetRange(preset, today);
    goToRange(range.from, range.to);
  }

  function handleCustomSubmit(e: FormEvent) {
    e.preventDefault();
    goToRange(fromInput, toInput);
  }

  const exportUrl = `/api/admin/collections/export?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  const presets: { key: Exclude<DateRangePreset, 'custom'>; label: string }[] = [
    { key: 'today', label: tx.presetToday },
    { key: 'yesterday', label: tx.presetYesterday },
    { key: 'this_week', label: tx.presetThisWeek },
    { key: 'this_month', label: tx.presetThisMonth },
    { key: 'last_month', label: tx.presetLastMonth },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {tx.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{tx.subtitle}</p>
        </div>
        <a href={exportUrl} className="gym-btn-secondary px-4 py-2 text-sm">
          <Download className="h-4 w-4" />
          {tx.exportCsv}
        </a>
      </div>

      {/* Filters */}
      <div className="gym-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => {
            const range = getPresetRange(p.key, today);
            const active = range.from === from && range.to === to;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => handlePreset(p.key)}
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCustomSubmit} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">{tx.from}</label>
            <input
              type="date"
              required
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
              className="gym-input mt-1 w-44 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">{tx.to}</label>
            <input
              type="date"
              required
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              className="gym-input mt-1 w-44 py-2 text-xs"
            />
          </div>
          <button type="submit" className="gym-btn-primary min-h-[38px] px-4 py-2 text-xs">
            {tx.apply}
          </button>
        </form>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs text-blue-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <p>{tx.noteIncludesInactive}</p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="gym-card border-t-4 border-t-emerald-500 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <IndianRupee className="h-4 w-4 text-emerald-600" />
            {tx.totalCollected}
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">
            {formatINR(summary.total)}
          </p>
        </div>

        <div className="gym-card border-t-4 border-t-blue-500 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Receipt className="h-4 w-4 text-blue-600" />
            {tx.paymentCount}
          </div>
          <p className="mt-2 text-2xl font-extrabold text-blue-700">{summary.count}</p>
        </div>

        {(['upi', 'cash', 'card'] as const).map((mode) => (
          <div key={mode} className="gym-card border-t-4 border-t-slate-300 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">
              {t.paymentModes[mode]}
            </p>
            <p className="mt-2 text-xl font-extrabold text-slate-900">
              {formatINR(summary.byMode[mode].total)}
            </p>
            <p className="text-xs text-slate-500">
              {summary.byMode[mode].count} {tx.colCount.toLowerCase()}
            </p>
          </div>
        ))}
      </div>

      {/* Per-day bar chart & table */}
      {summary.byDay.length > 0 && (
        <div className="gym-card p-5">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">{tx.dailyTitle}</h2>
          </div>

          <div className="mt-4 space-y-2.5">
            {summary.byDay.map((d) => {
              const pct = Math.max(4, Math.round((d.total / maxDayTotal) * 100));
              return (
                <div key={d.date} className="grid grid-cols-[100px_1fr_90px] items-center gap-3 text-xs">
                  <span className="font-medium text-slate-600">{formatDate(d.date, lang)}</span>
                  <div className="h-5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-right font-bold text-slate-900">
                    {formatINR(d.total)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Payments table */}
      <div className="gym-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">{tx.paymentsTitle}</h2>
        </div>

        {rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{tx.empty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">{tx.colDate}</th>
                  <th className="px-4 py-3 font-semibold">{tx.colMember}</th>
                  <th className="px-4 py-3 font-semibold">{tx.colMode}</th>
                  <th className="px-4 py-3 font-semibold">{tx.colNote}</th>
                  <th className="px-4 py-3 text-right font-semibold">{tx.colAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                      {formatDate(r.paid_on, lang)}
                    </td>
                    <td className="px-4 py-3">
                      {r.person_id ? (
                        <Link
                          href={`/admin/members/${r.person_id}`}
                          className="font-semibold text-emerald-700 hover:underline"
                        >
                          {r.person_name}
                        </Link>
                      ) : (
                        <span className="font-semibold text-slate-800">{r.person_name}</span>
                      )}
                      <div className="font-mono text-[11px] text-slate-500">
                        {r.member_code} • #{r.membership_id}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <AccentBadge tone={r.mode === 'upi' ? 'purple' : r.mode === 'cash' ? 'green' : 'blue'}>
                        {t.paymentModes[r.mode]}
                      </AccentBadge>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-slate-600">
                      {r.note || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-emerald-700">
                      {formatINR(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

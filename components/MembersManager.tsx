'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatDate, formatINR } from '@/lib/date';
import { formatTemplate } from '@/lib/i18n/messages';
import { filterMembers, searchMembers } from '@/lib/members';
import type { MemberFilter, MemberSummary } from '@/lib/types';
import { useLanguage } from './LanguageProvider';

export function MembersManager({
  members,
  initialFilter = 'all',
}: {
  members: MemberSummary[];
  initialFilter?: MemberFilter;
}) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<MemberFilter>(initialFilter);
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => searchMembers(filterMembers(members, filter), query),
    [members, filter, query],
  );

  const exportUrl = `/api/admin/members/export?filter=${encodeURIComponent(filter)}&q=${encodeURIComponent(query)}`;

  const tabs: { key: MemberFilter; label: string }[] = [
    { key: 'all', label: t.membersPage.filterAll },
    { key: 'expiring', label: t.membersPage.filterExpiring },
    { key: 'dues', label: t.membersPage.filterDues },
    { key: 'expired', label: t.membersPage.filterExpired },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.membersPage.title}</h1>
          <p className="text-sm text-slate-600">{t.membersPage.subtitle}</p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50"
        >
          ↓ {t.membersPage.exportCsv}
        </a>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === tab.key
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          placeholder={t.membersPage.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {t.membersPage.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">{t.membersPage.colCode}</th>
                <th className="px-4 py-3 font-semibold">{t.membersPage.colName}</th>
                <th className="px-4 py-3 font-semibold">{t.membersPage.colMobile}</th>
                <th className="px-4 py-3 font-semibold">{t.membersPage.colPlan}</th>
                <th className="px-4 py-3 font-semibold">{t.membersPage.colDates}</th>
                <th className="px-4 py-3 text-right font-semibold">{t.membersPage.colPaid}</th>
                <th className="px-4 py-3 text-right font-semibold">{t.membersPage.colDue}</th>
                <th className="px-4 py-3 text-right font-semibold">{t.membersPage.colDaysLeft}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.membership_id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                    {row.member_code}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/members/${row.person_id}`}
                      className="font-semibold text-emerald-700 hover:underline"
                    >
                      {row.person_name}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{row.mobile}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{row.plan_name}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                    <div>{formatDate(row.start_date, lang)}</div>
                    <div className="text-slate-500">→ {formatDate(row.end_date, lang)}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-slate-700">
                    {formatINR(row.paid)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <span
                      className={
                        row.due > 0.004
                          ? 'font-semibold text-rose-700'
                          : 'text-slate-500'
                      }
                    >
                      {formatINR(row.due)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        row.days_left < 0
                          ? 'bg-rose-100 text-rose-800'
                          : row.days_left <= 7
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {row.days_left < 0
                        ? formatTemplate(t.common.expiredAgo, { n: Math.abs(row.days_left) })
                        : row.days_left === 0
                          ? t.common.endsToday
                          : formatTemplate(t.common.daysLeft, { n: row.days_left })}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

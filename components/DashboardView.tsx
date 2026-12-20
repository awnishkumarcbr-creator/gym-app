'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatDate, formatINR } from '@/lib/date';
import { formatTemplate } from '@/lib/i18n/messages';
import type { DashboardStats } from '@/lib/members';
import type { ReminderRunReport } from '@/lib/reminders';
import { useLanguage } from './LanguageProvider';

export function DashboardView({
  stats,
  today,
}: {
  stats: DashboardStats;
  today: string;
}) {
  const { lang, t } = useLanguage();
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<ReminderRunReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRunDryRun() {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/reminders/run', { method: 'POST' });
      const data = (await res.json().catch(() => null)) as ReminderRunReport | null;
      if (!res.ok || !data) {
        setError(t.common.errorGeneric);
        return;
      }
      setReport(data);
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setRunning(false);
    }
  }

  const cards = [
    {
      label: t.dashboard.newInquiries,
      value: String(stats.newInquiries),
      href: '/admin/inquiries',
      accent: 'text-sky-700 bg-sky-50 border-sky-200',
    },
    {
      label: t.dashboard.activeTrials,
      value: String(stats.activeTrials),
      href: '/admin/inquiries',
      accent: 'text-violet-700 bg-violet-50 border-violet-200',
    },
    {
      label: t.dashboard.activeMembers,
      value: String(stats.activeMembers),
      href: '/admin/members',
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: t.dashboard.expiringSoon,
      value: String(stats.expiringSoon),
      href: '/admin/members?filter=expiring',
      accent: 'text-amber-700 bg-amber-50 border-amber-200',
    },
    {
      label: t.dashboard.totalDues,
      value: formatINR(stats.totalDues),
      href: '/admin/members?filter=dues',
      accent: 'text-rose-700 bg-rose-50 border-rose-200',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.dashboard.title}</h1>
          <p className="text-sm text-slate-600">{t.dashboard.subtitle}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
          {t.dashboard.todayLabel}: <span className="text-slate-900">{formatDate(today, lang)}</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md"
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className={`mt-2 inline-block rounded-lg border px-2.5 py-1 text-2xl font-bold ${card.accent}`}>
              {card.value}
            </p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-lg">
              <h2 className="text-base font-semibold text-slate-900">
                {t.dashboard.remindersTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {t.dashboard.remindersDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunDryRun}
              disabled={running}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {running ? t.dashboard.running : t.dashboard.runDryRun}
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          {report && (
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm text-emerald-900">
                {report.total === 0
                  ? formatTemplate(t.dashboard.dryRunEmpty, { date: formatDate(report.today, lang) })
                  : formatTemplate(t.dashboard.dryRunResult, {
                      n: report.total,
                      date: formatDate(report.today, lang),
                    })}
              </div>

              {report.items.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">{t.dashboard.tableKind}</th>
                        <th className="px-3 py-2 font-semibold">{t.dashboard.tableMember}</th>
                        <th className="px-3 py-2 font-semibold">{t.dashboard.tableTemplate}</th>
                        <th className="px-3 py-2 font-semibold">{t.dashboard.tableStatus}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {report.items.map((item, idx) => (
                        <tr key={`${item.person_id}-${item.kind}-${idx}`}>
                          <td className="px-3 py-2 font-medium text-slate-800">
                            {t.messageKinds[item.kind]}
                          </td>
                          <td className="px-3 py-2 text-slate-700">
                            <div>{item.person_name}</div>
                            <div className="text-[11px] text-slate-500">{item.mobile}</div>
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
                              {item.template}
                            </code>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {item.params.join(' • ')}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                              dry_run
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">{t.dashboard.quickActions}</h2>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/admin/inquiries"
              className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.dashboard.viewInquiries} →
            </Link>
            <Link
              href="/admin/members?filter=expiring"
              className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.dashboard.viewExpiring} →
            </Link>
            <Link
              href="/admin/members?filter=dues"
              className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.dashboard.viewDues} →
            </Link>
            <Link
              href="/admin/plans"
              className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.dashboard.managePlans} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

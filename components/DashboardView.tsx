'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  MessageCircle,
  Play,
  Receipt,
  RefreshCw,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import { formatDate, formatINR } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import { formatTemplate } from '@/lib/i18n/messages';
import type { DashboardStats } from '@/lib/members';
import type { ReminderRunReport } from '@/lib/reminders';
import type { MemberSummary, Plan, WhatsAppMode } from '@/lib/types';
import { buildManualMessageText, buildWhatsAppLink } from '@/lib/whatsapp/manual';
import { CollectPaymentDialog } from './CollectPaymentDialog';
import { DeactivateDialog } from './DeactivateDialog';
import { useLanguage } from './LanguageProvider';
import { MakeMemberDialog } from './MakeMemberDialog';
import { AccentBadge } from './StatusBadge';
import { useToast } from './ToastProvider';
import { WhatsAppButton } from './WhatsAppButton';

export function DashboardView({
  stats,
  allSummaries,
  overdueMembers,
  plans,
  today,
  todayCollection,
  monthCollection,
  whatsappMode,
}: {
  stats: DashboardStats;
  allSummaries: MemberSummary[];
  overdueMembers: MemberSummary[];
  plans: Plan[];
  today: string;
  todayCollection: number;
  monthCollection: number;
  whatsappMode: WhatsAppMode;
}) {
  const { lang, t, gymName } = useLanguage();
  const extra = getExtraMessages(lang);
  const router = useRouter();
  const { showToast } = useToast();

  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<ReminderRunReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [renewTarget, setRenewTarget] = useState<MemberSummary | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<MemberSummary | null>(null);
  const [collectTarget, setCollectTarget] = useState<{
    personId: string;
    personName: string;
    memberships: MemberSummary[];
  } | null>(null);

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

  const topCards = [
    {
      label: t.dashboard.newInquiries,
      value: String(stats.newInquiries),
      href: '/admin/inquiries',
      icon: UserPlus,
      iconBg: 'bg-blue-100 text-blue-700',
      border: 'border-t-blue-500',
      valueColor: 'text-blue-700',
    },
    {
      label: t.dashboard.activeTrials,
      value: String(stats.activeTrials),
      href: '/admin/inquiries',
      icon: Clock,
      iconBg: 'bg-purple-100 text-purple-700',
      border: 'border-t-purple-500',
      valueColor: 'text-purple-700',
    },
    {
      label: t.dashboard.activeMembers,
      value: String(stats.activeMembers),
      href: '/admin/members',
      icon: UserCheck,
      iconBg: 'bg-emerald-100 text-emerald-700',
      border: 'border-t-emerald-500',
      valueColor: 'text-emerald-700',
    },
    {
      label: t.dashboard.expiringSoon,
      value: String(stats.expiringSoon),
      href: '/admin/members?filter=expiring',
      waHref: '/admin/whatsapp#expiring',
      icon: CalendarClock,
      iconBg: 'bg-amber-100 text-amber-700',
      border: 'border-t-amber-500',
      valueColor: 'text-amber-700',
    },
    {
      label: t.dashboard.overdue,
      value: String(stats.overdueCount),
      href: '/admin/members?filter=overdue',
      waHref: '/admin/whatsapp#overdue',
      icon: AlertTriangle,
      iconBg: 'bg-rose-100 text-rose-700',
      border: 'border-t-rose-500',
      valueColor: 'text-rose-700',
    },
    {
      label: extra.dashboardExtra.inactiveCard,
      value: String(stats.inactiveCount),
      href: '/admin/members?filter=inactive',
      icon: UserX,
      iconBg: 'bg-slate-200 text-slate-700',
      border: 'border-t-slate-400',
      valueColor: 'text-slate-700',
    },
  ];

  const monthStart = `${today.slice(0, 7)}-01`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.dashboard.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{t.dashboard.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-xs">
            {t.dashboard.todayLabel}:{' '}
            <span className="text-slate-900">{formatDate(today, lang)}</span>
          </div>
          <Link href="/admin/whatsapp" className="gym-btn-primary px-3.5 py-2 text-xs">
            <MessageCircle className="h-4 w-4" />
            {t.dashboard.openWhatsAppList}
          </Link>
        </div>
      </div>

      {/* 6 Status Count Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {topCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`gym-card flex flex-col justify-between border-t-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md ${card.border}`}
            >
              <Link href={card.href} className="block">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-xs font-semibold text-slate-500">{card.label}</p>
                <p className={`mt-1 text-2xl font-extrabold tracking-tight ${card.valueColor}`}>
                  {card.value}
                </p>
              </Link>
              {card.waHref && (
                <Link
                  href={card.waHref}
                  className="mt-3 inline-flex items-center gap-1 self-start rounded-lg bg-[#16a34a]/10 px-2 py-1 text-[11px] font-semibold text-[#15803d] hover:bg-[#16a34a]/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {t.whatsappPage.buttonLabel}
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {/* Money Cards: Total Dues (with breakdown) + Today's & This Month's Collection */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="gym-card border-t-4 border-t-orange-500 p-5">
          <div className="flex items-start justify-between gap-2">
            <Link href="/admin/dues" className="block">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                <IndianRupee className="h-5 w-5" />
              </span>
              <p className="mt-3 text-xs font-semibold text-slate-500">{t.dashboard.totalDues}</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-orange-700">
                {formatINR(stats.totalDues)}
              </p>
            </Link>
            <Link
              href="/admin/whatsapp#dues"
              className="inline-flex items-center gap-1 rounded-lg bg-[#16a34a]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#15803d] hover:bg-[#16a34a]/20"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {t.whatsappPage.buttonLabel}
            </Link>
          </div>
          <p className="mt-2 text-xs font-medium text-slate-600">
            {formatTemplate(extra.dashboardExtra.duesBreakdown, {
              active: formatINR(stats.activeDues),
              overdue: formatINR(stats.overdueDues),
            })}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {formatTemplate(extra.dashboardExtra.inactiveUnpaid, {
              amount: formatINR(stats.inactiveUnpaid),
            })}
          </p>
        </div>

        <Link
          href={`/admin/collections?from=${encodeURIComponent(today)}&to=${encodeURIComponent(today)}`}
          className="gym-card border-t-4 border-t-emerald-500 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Receipt className="h-5 w-5" />
          </span>
          <p className="mt-3 text-xs font-semibold text-slate-500">
            {extra.dashboardExtra.todayCollection}
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-emerald-700">
            {formatINR(todayCollection)}
          </p>
        </Link>

        <Link
          href={`/admin/collections?from=${encodeURIComponent(monthStart)}&to=${encodeURIComponent(today)}`}
          className="gym-card border-t-4 border-t-teal-500 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
            <IndianRupee className="h-5 w-5" />
          </span>
          <p className="mt-3 text-xs font-semibold text-slate-500">
            {extra.dashboardExtra.monthCollection}
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-teal-700">
            {formatINR(monthCollection)}
          </p>
        </Link>
      </div>

      {/* Overdue Members Section */}
      <section className="gym-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-rose-50/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-rose-950">
                {t.dashboard.overdueSectionTitle}
              </h2>
              <p className="text-xs text-rose-800/80">{t.dashboard.overdueSectionSubtitle}</p>
            </div>
          </div>
          <Link
            href="/admin/members?filter=overdue"
            className="text-xs font-semibold text-rose-700 hover:underline"
          >
            {t.dashboard.viewOverdue} →
          </Link>
        </div>

        {overdueMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-5 py-10 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            <p className="text-sm font-medium text-slate-600">{t.dashboard.overdueEmpty}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">{t.membersPage.colName}</th>
                  <th className="px-4 py-3 font-semibold">{t.membersPage.colMobile}</th>
                  <th className="px-4 py-3 font-semibold">{t.dashboard.colDaysOverdue}</th>
                  <th className="px-4 py-3 font-semibold">{t.dashboard.colLastPlan}</th>
                  <th className="px-4 py-3 text-right font-semibold">{t.dashboard.colDue}</th>
                  <th className="px-4 py-3 text-right font-semibold">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {overdueMembers.map((row) => {
                  const message = buildManualMessageText('overdue', row.language, {
                    name: row.person_name,
                    gymName,
                    plan: row.plan_name,
                    endDate: row.end_date,
                    due: row.due,
                  });
                  const waLink = buildWhatsAppLink(row.mobile, message);
                  const personMems = allSummaries.filter((m) => m.person_id === row.person_id);
                  const hasAnyDue = personMems.some((m) => m.due > 0.004);

                  return (
                    <tr key={row.membership_id} className="bg-rose-50/20 hover:bg-rose-50/60">
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/admin/members/${row.person_id}`}
                          className="font-semibold text-slate-900 hover:text-emerald-700 hover:underline"
                        >
                          {row.person_name}
                        </Link>
                        <div className="font-mono text-[11px] text-slate-500">
                          {row.member_code}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">{row.mobile}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <AccentBadge tone="red">
                          {formatTemplate(t.common.overdueDays, { n: row.overdue_days })}
                        </AccentBadge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        <div>{row.plan_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatDate(row.end_date, lang)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-orange-700">
                        {formatINR(row.due)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <WhatsAppButton
                            href={waLink}
                            personId={row.person_id}
                            membershipId={row.membership_id}
                            kind="overdue"
                            compact
                          />
                          {hasAnyDue && (
                            <button
                              type="button"
                              onClick={() =>
                                setCollectTarget({
                                  personId: row.person_id,
                                  personName: row.person_name,
                                  memberships: personMems,
                                })
                              }
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-orange-300 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100"
                            >
                              <IndianRupee className="h-3.5 w-3.5" />
                              {extra.collect.button}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setRenewTarget(row)}
                            className="gym-btn-primary min-h-[36px] px-2.5 py-1.5 text-xs"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {t.membersPage.renew}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeactivateTarget(row)}
                            className="gym-btn-danger min-h-[36px] px-2.5 py-1.5 text-xs"
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="gym-card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-lg">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {t.dashboard.remindersTitle}
                </h2>
                <AccentBadge tone={whatsappMode === 'api' ? 'green' : 'blue'}>
                  {whatsappMode === 'api'
                    ? t.dashboard.remindersModeApi
                    : t.dashboard.remindersModeManual}
                </AccentBadge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {t.dashboard.remindersDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunDryRun}
              disabled={running}
              className="gym-btn-secondary px-4 py-2 text-xs disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? t.dashboard.running : t.dashboard.runDryRun}
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          {report && (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-900">
                {report.total === 0
                  ? formatTemplate(t.dashboard.dryRunEmpty, { date: formatDate(report.today, lang) })
                  : formatTemplate(t.dashboard.dryRunResult, {
                      n: report.total,
                      date: formatDate(report.today, lang),
                    })}
              </div>

              {report.items.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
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
                          <td className="px-3 py-2 font-semibold text-slate-800">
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
                            <AccentBadge tone="amber">dry_run</AccentBadge>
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

        <div className="gym-card p-5">
          <h2 className="text-base font-bold text-slate-900">{t.dashboard.quickActions}</h2>
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/admin/inquiries" className="gym-btn-secondary justify-between px-3.5 py-2.5 text-sm">
              <span className="inline-flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-blue-600" />
                {t.dashboard.viewInquiries}
              </span>
              <span>→</span>
            </Link>
            <Link href="/admin/dues" className="gym-btn-secondary justify-between px-3.5 py-2.5 text-sm">
              <span className="inline-flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-orange-600" />
                {t.dashboard.viewDues}
              </span>
              <span>→</span>
            </Link>
            <Link href="/admin/collections" className="gym-btn-secondary justify-between px-3.5 py-2.5 text-sm">
              <span className="inline-flex items-center gap-2">
                <Receipt className="h-4 w-4 text-emerald-600" />
                {t.nav.collections}
              </span>
              <span>→</span>
            </Link>
            <Link href="/admin/plans" className="gym-btn-secondary justify-between px-3.5 py-2.5 text-sm">
              <span className="inline-flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-purple-600" />
                {t.dashboard.managePlans}
              </span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </div>

      {renewTarget && (
        <MakeMemberDialog
          open={true}
          onClose={() => setRenewTarget(null)}
          onSuccess={() => {
            showToast(`${renewTarget.person_name}: ${t.makeMemberDialog.success}`);
            router.refresh();
          }}
          personId={renewTarget.person_id}
          personName={renewTarget.person_name}
          plans={plans}
          defaultStartDate={today}
          isRenewal={true}
        />
      )}

      {deactivateTarget && (
        <DeactivateDialog
          open={true}
          personId={deactivateTarget.person_id}
          personName={deactivateTarget.person_name}
          onClose={() => setDeactivateTarget(null)}
          onSuccess={() => {
            showToast(
              formatTemplate(t.deactivateDialog.success, { name: deactivateTarget.person_name }),
            );
            router.refresh();
          }}
        />
      )}

      {collectTarget && (
        <CollectPaymentDialog
          open={true}
          personId={collectTarget.personId}
          personName={collectTarget.personName}
          memberships={collectTarget.memberships}
          defaultDate={today}
          onClose={() => setCollectTarget(null)}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}

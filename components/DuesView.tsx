'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CheckCircle2, IndianRupee } from 'lucide-react';
import { formatDate, formatINR, roundMoney } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import { formatTemplate } from '@/lib/i18n/messages';
import type { MemberSummary } from '@/lib/types';
import { buildManualMessageText, buildWhatsAppLink } from '@/lib/whatsapp/manual';
import { CollectPaymentDialog } from './CollectPaymentDialog';
import { useLanguage } from './LanguageProvider';
import { AccentBadge, VerifiedBadge } from './StatusBadge';
import { WhatsAppButton } from './WhatsAppButton';

type DuesTab = 'active' | 'expired' | 'inactive';

export function DuesView({
  allSummaries,
  today,
}: {
  allSummaries: MemberSummary[];
  today: string;
}) {
  const { lang, t, gymName } = useLanguage();
  const extra = getExtraMessages(lang);
  const tx = extra.dues;
  const router = useRouter();

  const [tab, setTab] = useState<DuesTab>('active');
  const [collectTarget, setCollectTarget] = useState<{
    personId: string;
    personName: string;
    memberships: MemberSummary[];
  } | null>(null);

  const dueRows = useMemo(() => {
    const positive = allSummaries.filter((r) => r.due > 0.004);
    if (tab === 'inactive') {
      return positive
        .filter((r) => r.person_status === 'inactive')
        .sort((a, b) => b.due - a.due);
    }
    if (tab === 'expired') {
      return positive
        .filter((r) => r.person_status !== 'inactive' && r.days_left < 0)
        .sort((a, b) => b.due - a.due);
    }
    return positive
      .filter((r) => r.person_status !== 'inactive' && r.days_left >= 0)
      .sort((a, b) => b.due - a.due);
  }, [allSummaries, tab]);

  const totalShown = useMemo(
    () => roundMoney(dueRows.reduce((sum, r) => sum + r.due, 0)),
    [dueRows],
  );

  const tabs: { key: DuesTab; label: string; activeCls: string }[] = [
    { key: 'active', label: tx.filterActive, activeCls: 'bg-emerald-600 text-white' },
    { key: 'expired', label: tx.filterExpired, activeCls: 'bg-rose-600 text-white' },
    { key: 'inactive', label: tx.filterInactive, activeCls: 'bg-slate-700 text-white' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {tx.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{tx.subtitle}</p>
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-bold text-orange-800">
          {tx.totalShown}: {formatINR(totalShown)}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold shadow-xs transition ${
              tab === item.key
                ? item.activeCls
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {dueRows.length === 0 ? (
        <div className="gym-card flex flex-col items-center justify-center gap-2 border-dashed p-10 text-center">
          <CheckCircle2 className="h-9 w-9 text-emerald-500" />
          <p className="text-sm font-medium text-slate-500">{tx.empty}</p>
        </div>
      ) : (
        <div className="gym-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">{tx.colMember}</th>
                  <th className="px-4 py-3.5 font-semibold">{tx.colPlan}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{tx.colFee}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{tx.colPaid}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{tx.colDue}</th>
                  <th className="px-4 py-3.5 font-semibold">{tx.colStatus}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {dueRows.map((row) => {
                  const waText = buildManualMessageText('due_reminder', row.language, {
                    name: row.person_name,
                    gymName,
                    plan: row.plan_name,
                    endDate: row.end_date,
                    due: row.due,
                  });
                  const waLink = buildWhatsAppLink(row.mobile, waText);
                  const personMems = allSummaries.filter((m) => m.person_id === row.person_id);

                  return (
                    <tr key={row.membership_id} className="bg-orange-50/20 hover:bg-orange-50/50">
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/members/${row.person_id}`}
                            className="font-semibold text-emerald-700 hover:underline"
                          >
                            {row.person_name}
                          </Link>
                          {row.mobile_verified && <VerifiedBadge />}
                        </div>
                        <div className="text-xs text-slate-500">{row.mobile}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        <div className="font-medium">{row.plan_name}</div>
                        <div className="text-xs text-slate-500">
                          {formatDate(row.end_date, lang)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-slate-700">
                        {formatINR(row.total_fee)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-emerald-700">
                        {formatINR(row.paid)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-extrabold text-orange-700">
                        {formatINR(row.due)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {row.person_status === 'inactive' ? (
                          <AccentBadge tone="gray">{t.statuses.inactive}</AccentBadge>
                        ) : row.days_left < 0 ? (
                          <AccentBadge tone="red">
                            {formatTemplate(t.common.overdueDays, { n: Math.abs(row.days_left) })}
                          </AccentBadge>
                        ) : (
                          <AccentBadge tone="green">
                            {formatTemplate(t.common.daysLeft, { n: row.days_left })}
                          </AccentBadge>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex justify-end gap-2">
                          <WhatsAppButton
                            href={waLink}
                            personId={row.person_id}
                            membershipId={row.membership_id}
                            kind="due_reminder"
                            compact
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setCollectTarget({
                                personId: row.person_id,
                                personName: row.person_name,
                                memberships: personMems,
                              })
                            }
                            className="gym-btn-primary min-h-[36px] px-3 py-1.5 text-xs"
                          >
                            <IndianRupee className="h-3.5 w-3.5" />
                            {extra.collect.button}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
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

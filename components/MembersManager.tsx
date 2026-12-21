'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Download,
  IndianRupee,
  Pencil,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { formatDate, formatDateTimeIST, formatINR } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import { formatTemplate } from '@/lib/i18n/messages';
import { filterMembers, filterPeople, searchMembers } from '@/lib/members';
import type { MemberFilter, MemberSummary, Person, Plan } from '@/lib/types';
import {
  buildManualMessageText,
  buildWhatsAppLink,
  pickMemberWhatsAppKind,
} from '@/lib/whatsapp/manual';
import { CollectPaymentDialog } from './CollectPaymentDialog';
import { DeactivateDialog } from './DeactivateDialog';
import { EditPersonDialog } from './EditPersonDialog';
import { ExtendMembershipDialog } from './ExtendMembershipDialog';
import { useLanguage } from './LanguageProvider';
import { MakeMemberDialog } from './MakeMemberDialog';
import { AccentBadge, StatusBadge, VerifiedBadge } from './StatusBadge';
import { useToast } from './ToastProvider';
import { WhatsAppButton } from './WhatsAppButton';

export function MembersManager({
  members,
  allSummaries,
  inactivePeople,
  plans,
  today,
  initialFilter = 'all',
}: {
  members: MemberSummary[];
  allSummaries: MemberSummary[];
  inactivePeople: Person[];
  plans: Plan[];
  today: string;
  initialFilter?: MemberFilter;
}) {
  const { lang, t, gymName } = useLanguage();
  const extra = getExtraMessages(lang);
  const router = useRouter();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<MemberFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const [renewTarget, setRenewTarget] = useState<MemberSummary | null>(null);
  const [extendTarget, setExtendTarget] = useState<MemberSummary | null>(null);
  const [collectTarget, setCollectTarget] = useState<{
    personId: string;
    personName: string;
    memberships: MemberSummary[];
  } | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<MemberSummary | null>(null);
  const [editTarget, setEditTarget] = useState<Person | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);

  async function openEditById(personId: string) {
    setLoadingEditId(personId);
    try {
      const res = await fetch(`/api/admin/people/${personId}`);
      const data = (await res.json().catch(() => ({}))) as { person?: Person };
      if (!res.ok || !data.person) {
        showToast(t.common.errorGeneric, 'error');
        return;
      }
      setEditTarget(data.person);
    } catch {
      showToast(t.common.errorGeneric, 'error');
    } finally {
      setLoadingEditId(null);
    }
  }

  const filteredMembers = useMemo(
    () => (filter === 'inactive' ? [] : searchMembers(filterMembers(members, filter), query)),
    [members, filter, query],
  );

  const filteredInactive = useMemo(
    () => (filter === 'inactive' ? filterPeople(inactivePeople, query) : []),
    [inactivePeople, filter, query],
  );

  const exportUrl = `/api/admin/members/export?filter=${encodeURIComponent(filter)}&q=${encodeURIComponent(query)}`;

  const tabs: { key: MemberFilter; label: string; activeCls: string }[] = [
    { key: 'all', label: t.membersPage.filterAll, activeCls: 'bg-emerald-600 text-white' },
    { key: 'expiring', label: t.membersPage.filterExpiring, activeCls: 'bg-amber-500 text-white' },
    { key: 'overdue', label: t.membersPage.filterOverdue, activeCls: 'bg-rose-600 text-white' },
    { key: 'overdue30', label: t.membersPage.filterOverdue30, activeCls: 'bg-rose-800 text-white' },
    { key: 'dues', label: t.membersPage.filterDues, activeCls: 'bg-orange-600 text-white' },
    { key: 'inactive', label: `${t.membersPage.filterInactive} (${inactivePeople.length})`, activeCls: 'bg-slate-700 text-white' },
  ];

  async function handleReactivate(person: Person) {
    setReactivatingId(person.id);
    try {
      const res = await fetch(`/api/admin/people/${person.id}/reactivate`, {
        method: 'POST',
      });
      if (!res.ok) {
        showToast(t.common.errorGeneric, 'error');
        return;
      }
      showToast(formatTemplate(t.deactivateDialog.reactivateSuccess, { name: person.name }));
      router.refresh();
    } catch {
      showToast(t.common.errorGeneric, 'error');
    } finally {
      setReactivatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.membersPage.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{t.membersPage.subtitle}</p>
        </div>
        <a href={exportUrl} className="gym-btn-secondary px-4 py-2 text-sm">
          <Download className="h-4 w-4" />
          {t.membersPage.exportCsv}
        </a>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-xs transition ${
                filter === tab.key
                  ? tab.activeCls
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder={t.membersPage.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="gym-input pl-9"
          />
        </div>
      </div>

      {filter === 'inactive' ? (
        filteredInactive.length === 0 ? (
          <div className="gym-card flex flex-col items-center justify-center gap-2 border-dashed p-10 text-center">
            <Users className="h-9 w-9 text-slate-300" />
            <p className="text-sm font-medium text-slate-500">{t.membersPage.inactiveEmpty}</p>
          </div>
        ) : (
          <div className="gym-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold">{t.membersPage.colCode}</th>
                    <th className="px-4 py-3.5 font-semibold">{t.membersPage.colName}</th>
                    <th className="px-4 py-3.5 font-semibold">{t.membersPage.colMobile}</th>
                    <th className="px-4 py-3.5 font-semibold">{t.membersPage.colDeactivated}</th>
                    <th className="px-4 py-3.5 font-semibold">{t.membersPage.colReason}</th>
                    <th className="px-4 py-3.5 text-right font-semibold">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredInactive.map((person) => (
                    <tr key={person.id} className="bg-slate-50/40 hover:bg-slate-100/60">
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-500">
                        {person.member_code}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/members/${person.id}`}
                            className="font-semibold text-slate-800 hover:text-emerald-700 hover:underline"
                          >
                            {person.name}
                          </Link>
                          <StatusBadge status="inactive" />
                          {person.mobile_verified && <VerifiedBadge />}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        {person.mobile}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTimeIST(person.deactivated_at, lang)}
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-xs text-slate-600">
                        {person.deactivation_reason || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={reactivatingId === person.id}
                          onClick={() => handleReactivate(person)}
                          className="gym-btn-primary min-h-[36px] px-3 py-1.5 text-xs disabled:opacity-60"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          {t.membersPage.reactivate}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredMembers.length === 0 ? (
        <div className="gym-card flex flex-col items-center justify-center gap-2 border-dashed p-10 text-center">
          <Users className="h-9 w-9 text-slate-300" />
          <p className="text-sm font-medium text-slate-500">{t.membersPage.empty}</p>
        </div>
      ) : (
        <div className="gym-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">{t.membersPage.colCode}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.membersPage.colName}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.membersPage.colMobile}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.membersPage.colPlan}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.membersPage.colDates}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{t.membersPage.colPaid}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{t.membersPage.colDue}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.membersPage.colDaysLeft}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredMembers.map((row) => {
                  const isOverdue = row.days_left < 0;
                  const isExpiring = !isOverdue && row.days_left <= 7;
                  const hasDues = row.due > 0.004;
                  const waKind = pickMemberWhatsAppKind(row);
                  const waText = buildManualMessageText(waKind, row.language, {
                    name: row.person_name,
                    gymName,
                    plan: row.plan_name,
                    endDate: row.end_date,
                    due: row.due,
                  });
                  const waLink = buildWhatsAppLink(row.mobile, waText);
                  const personMems = allSummaries.filter((m) => m.person_id === row.person_id);
                  const hasAnyDue = personMems.some((m) => m.due > 0.004);

                  const rowBg = isOverdue
                    ? 'bg-rose-50/55 hover:bg-rose-50'
                    : isExpiring
                      ? 'bg-amber-50/40 hover:bg-amber-50/70'
                      : hasDues
                        ? 'bg-orange-50/30 hover:bg-orange-50/60'
                        : 'hover:bg-slate-50/80';

                  return (
                    <tr key={row.membership_id} className={rowBg}>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-500">
                        {row.member_code}
                      </td>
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
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">{row.mobile}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        {row.plan_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                        <div>{formatDate(row.start_date, lang)}</div>
                        <div className="text-slate-500">→ {formatDate(row.end_date, lang)}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-slate-700">
                        {formatINR(row.paid)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <span className={hasDues ? 'font-bold text-orange-700' : 'text-slate-500'}>
                          {formatINR(row.due)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {isOverdue ? (
                            <AccentBadge tone="red">
                              {formatTemplate(t.common.overdueDays, { n: row.overdue_days })}
                            </AccentBadge>
                          ) : isExpiring ? (
                            <AccentBadge tone="amber">
                              {row.days_left === 0
                                ? t.common.endsToday
                                : formatTemplate(t.common.daysLeft, { n: row.days_left })}
                            </AccentBadge>
                          ) : (
                            <AccentBadge tone="green">
                              {formatTemplate(t.common.daysLeft, { n: row.days_left })}
                            </AccentBadge>
                          )}
                          {hasDues && (
                            <AccentBadge tone="orange">{t.membersPage.badgeHasDues}</AccentBadge>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex justify-end gap-1.5">
                          <WhatsAppButton
                            href={waLink}
                            personId={row.person_id}
                            membershipId={row.membership_id}
                            kind={waKind}
                            compact
                          />
                          <button
                            type="button"
                            disabled={loadingEditId === row.person_id}
                            onClick={() => void openEditById(row.person_id)}
                            title={t.common.edit}
                            aria-label={t.common.edit}
                            className="gym-btn-secondary min-h-[36px] px-2.5 py-1.5 text-xs disabled:opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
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
                              title={extra.collect.button}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-orange-300 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100"
                            >
                              <IndianRupee className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setExtendTarget(row)}
                            title={extra.extend.button}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenewTarget(row)}
                            title={t.membersPage.renew}
                            className="gym-btn-primary min-h-[36px] px-2.5 py-1.5 text-xs"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeactivateTarget(row)}
                            title={t.membersPage.deactivate}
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
        </div>
      )}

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

      {extendTarget && (
        <ExtendMembershipDialog
          open={true}
          membershipId={extendTarget.membership_id}
          personId={extendTarget.person_id}
          personName={extendTarget.person_name}
          currentEndDate={extendTarget.end_date}
          onClose={() => setExtendTarget(null)}
          onSuccess={() => router.refresh()}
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

      <EditPersonDialog
        open={Boolean(editTarget)}
        person={editTarget}
        onClose={() => setEditTarget(null)}
        onReload={() => {
          if (editTarget) void openEditById(editTarget.id);
        }}
        onSaved={(_updated, mobileChanged) => {
          showToast(
            mobileChanged
              ? lang === 'hi'
                ? 'विवरण सहेजा गया। नया मोबाइल नंबर असत्यापित है।'
                : 'Details saved. The new mobile number is not verified.'
              : t.common.saved,
          );
          router.refresh();
        }}
      />
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CalendarPlus,
  CreditCard,
  FileClock,
  History,
  IndianRupee,
  MessageSquare,
  Pencil,
  RefreshCw,
  UserCheck,
  UserMinus,
} from 'lucide-react';
import { formatDate, formatDateTimeIST, formatINR } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import { formatTemplate } from '@/lib/i18n/messages';
import type {
  MemberSummary,
  MembershipExtension,
  MessageLog,
  Payment,
  Person,
  PersonChange,
  Plan,
} from '@/lib/types';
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
import { VoidPaymentDialog } from './VoidPaymentDialog';
import { WhatsAppButton } from './WhatsAppButton';

export function MemberDetailView({
  person,
  memberships,
  payments,
  extensions,
  personChanges,
  messageLogs,
  plans,
  today,
}: {
  person: Person;
  memberships: MemberSummary[];
  payments: Payment[];
  extensions: MembershipExtension[];
  personChanges: PersonChange[];
  messageLogs: MessageLog[];
  plans: Plan[];
  today: string;
}) {
  const { lang, t, gymName } = useLanguage();
  const extra = getExtraMessages(lang);
  const router = useRouter();
  const { showToast } = useToast();

  const [showRenew, setShowRenew] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showExtend, setShowExtend] = useState(false);
  const [showCollect, setShowCollect] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [voidTarget, setVoidTarget] = useState<Payment | null>(null);
  const [reactivating, setReactivating] = useState(false);

  const latest = memberships[0] ?? null;
  const hasAnyDue = memberships.some((m) => m.due > 0.004);
  const waKind = latest
    ? pickMemberWhatsAppKind(latest)
    : person.status === 'trial'
      ? 'trial_followup'
      : 'welcome';
  const waText = buildManualMessageText(waKind, person.language, {
    name: person.name,
    gymName,
    plan: latest?.plan_name,
    endDate: latest?.end_date,
    due: latest?.due,
  });
  const waLink = buildWhatsAppLink(person.mobile, waText);

  async function handleReactivate() {
    setReactivating(true);
    try {
      const res = await fetch(`/api/admin/people/${person.id}/reactivate`, { method: 'POST' });
      if (!res.ok) {
        showToast(t.common.errorGeneric, 'error');
        return;
      }
      showToast(formatTemplate(t.deactivateDialog.reactivateSuccess, { name: person.name }));
      router.refresh();
    } finally {
      setReactivating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/members"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.memberDetail.backToMembers}
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{person.name}</h1>
            <StatusBadge status={person.status} />
            {person.mobile_verified && <VerifiedBadge />}
          </div>
          <p className="mt-0.5 font-mono text-xs text-slate-500">{person.member_code}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <WhatsAppButton
            href={waLink}
            personId={person.id}
            membershipId={latest?.membership_id ?? null}
            kind={waKind}
            label={t.whatsappPage.buttonLabel}
          />
          <button
            type="button"
            onClick={() => setShowEdit(true)}
            className="gym-btn-secondary min-h-[40px] px-3.5 py-2 text-xs"
          >
            <Pencil className="h-4 w-4" />
            {t.common.edit}
          </button>
          {hasAnyDue && (
            <button
              type="button"
              onClick={() => setShowCollect(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-100"
            >
              <IndianRupee className="h-4 w-4" />
              {extra.collect.button}
            </button>
          )}
          {latest && (
            <button
              type="button"
              onClick={() => setShowExtend(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <CalendarPlus className="h-4 w-4" />
              {extra.extend.button}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowRenew(true)}
            className="gym-btn-primary min-h-[40px] px-4 py-2 text-xs"
          >
            <RefreshCw className="h-4 w-4" />
            {t.memberDetail.renewButton}
          </button>
          {person.status === 'inactive' ? (
            <button
              type="button"
              disabled={reactivating}
              onClick={handleReactivate}
              className="gym-btn-secondary min-h-[40px] px-4 py-2 text-xs disabled:opacity-60"
            >
              <UserCheck className="h-4 w-4" />
              {t.memberDetail.reactivateButton}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowDeactivate(true)}
              className="gym-btn-danger min-h-[40px] px-4 py-2 text-xs"
            >
              <UserMinus className="h-4 w-4" />
              {t.memberDetail.deactivateButton}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="gym-card p-5">
          <h2 className="text-base font-bold text-slate-900">{t.memberDetail.personalDetails}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.memberDetail.status}</dt>
              <dd className="mt-1">
                <StatusBadge status={person.status} />
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.memberDetail.mobile}</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 font-medium text-slate-900">
                <span>{person.mobile}</span>
                {person.mobile_verified && <VerifiedBadge />}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.memberDetail.dob}</dt>
              <dd className="mt-0.5 text-slate-900">{formatDate(person.dob, lang)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.memberDetail.address}</dt>
              <dd className="mt-0.5 text-slate-900">{person.address || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.memberDetail.language}</dt>
              <dd className="mt-0.5 text-slate-900">
                {person.language === 'hi' ? 'हिन्दी' : 'English'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.memberDetail.aadhaarLast4}</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {person.aadhaar_last4 ? `XXXX-XXXX-${person.aadhaar_last4}` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.memberDetail.consent}</dt>
              <dd className="mt-0.5 text-slate-900">
                {person.consent ? t.common.yes : t.common.no}
              </dd>
            </div>
            {person.internal_note && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <dt className="text-xs font-semibold text-amber-800">
                  {lang === 'hi' ? 'आंतरिक नोट' : 'Internal Note'}
                </dt>
                <dd className="mt-0.5 whitespace-pre-line text-xs text-amber-950">
                  {person.internal_note}
                </dd>
              </div>
            )}
            {person.status === 'inactive' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <dt className="text-xs font-semibold text-slate-600">
                  {t.memberDetail.deactivatedAt}
                </dt>
                <dd className="mt-0.5 text-xs text-slate-800">
                  {formatDateTimeIST(person.deactivated_at, lang)}
                </dd>
                {person.deactivation_reason && (
                  <>
                    <dt className="mt-2 text-xs font-semibold text-slate-600">
                      {t.memberDetail.deactivationReason}
                    </dt>
                    <dd className="mt-0.5 text-xs text-slate-800">{person.deactivation_reason}</dd>
                  </>
                )}
              </div>
            )}
          </dl>
        </div>

        <div className="space-y-6 lg:col-span-2">
          {/* Membership History */}
          <div className="gym-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <History className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                {t.memberDetail.membershipHistory}
              </h2>
            </div>
            {memberships.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">{t.memberDetail.noMemberships}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">{t.membersPage.colPlan}</th>
                      <th className="px-4 py-3 font-semibold">{t.membersPage.colDates}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.membersPage.colFee}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.membersPage.colPaid}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.membersPage.colDue}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.membersPage.colDaysLeft}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {memberships.map((m) => (
                      <tr key={m.membership_id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-slate-500">#{m.membership_id}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{m.plan_name}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDate(m.start_date, lang)} → {formatDate(m.end_date, lang)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-slate-700">
                          {formatINR(m.total_fee)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-emerald-700">
                          {formatINR(m.paid)}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                            m.due > 0.004 ? 'text-orange-700' : 'text-slate-500'
                          }`}
                        >
                          {formatINR(m.due)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {m.is_overdue ? (
                            <AccentBadge tone="red">
                              {formatTemplate(t.common.overdueDays, { n: m.overdue_days })}
                            </AccentBadge>
                          ) : m.days_left < 0 ? (
                            <AccentBadge tone="gray">
                              {formatTemplate(t.common.expiredAgo, { n: Math.abs(m.days_left) })}
                            </AccentBadge>
                          ) : m.days_left <= 7 ? (
                            <AccentBadge tone="amber">
                              {m.days_left === 0
                                ? t.common.endsToday
                                : formatTemplate(t.common.daysLeft, { n: m.days_left })}
                            </AccentBadge>
                          ) : (
                            <AccentBadge tone="green">
                              {formatTemplate(t.common.daysLeft, { n: m.days_left })}
                            </AccentBadge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Extension History */}
          <div className="gym-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <CalendarPlus className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">{extra.extend.historyTitle}</h2>
            </div>
            {extensions.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">{extra.extend.historyEmpty}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{extra.extend.colDate}</th>
                      <th className="px-4 py-3 font-semibold">{extra.extend.colDays}</th>
                      <th className="px-4 py-3 font-semibold">{extra.extend.colChange}</th>
                      <th className="px-4 py-3 font-semibold">{extra.extend.colReason}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {extensions.map((ext) => (
                      <tr key={ext.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTimeIST(ext.created_at, lang)}
                        </td>
                        <td className="px-4 py-3">
                          <AccentBadge tone="blue">+{ext.days}d</AccentBadge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                          {formatDate(ext.old_end_date, lang)} →{' '}
                          <span className="font-semibold text-emerald-700">
                            {formatDate(ext.new_end_date, lang)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{ext.reason || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payment History (with Void button) */}
          <div className="gym-card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {t.memberDetail.paymentHistory}
                </h2>
              </div>
              {hasAnyDue && (
                <button
                  type="button"
                  onClick={() => setShowCollect(true)}
                  className="gym-btn-primary px-3 py-1.5 text-xs"
                >
                  <IndianRupee className="h-3.5 w-3.5" />
                  {extra.collect.button}
                </button>
              )}
            </div>
            {payments.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">{t.memberDetail.noPayments}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{t.memberDetail.paidOnLabel}</th>
                      <th className="px-4 py-3 font-semibold">{t.memberDetail.colMembership}</th>
                      <th className="px-4 py-3 font-semibold">{t.memberDetail.modeLabel}</th>
                      <th className="px-4 py-3 font-semibold">{extra.collections.colNote}</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        {t.memberDetail.amountLabel}
                      </th>
                      <th className="px-4 py-3 text-right font-semibold">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {payments.map((pay) => (
                      <tr
                        key={pay.id}
                        className={pay.is_voided ? 'bg-slate-50/80 opacity-75' : 'hover:bg-slate-50'}
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                          {formatDate(pay.paid_on, lang)}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500">
                          #{pay.membership_id}
                        </td>
                        <td className="px-4 py-3 uppercase text-slate-600">
                          {t.paymentModes[pay.mode]}
                        </td>
                        <td className="max-w-[200px] px-4 py-3 text-slate-600">
                          <div>{pay.note || '—'}</div>
                          {pay.is_voided && pay.void_reason && (
                            <div className="mt-0.5 text-[11px] text-rose-600">
                              {pay.void_reason}
                            </div>
                          )}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 text-right font-bold ${
                            pay.is_voided ? 'text-slate-400 line-through' : 'text-emerald-700'
                          }`}
                        >
                          {formatINR(pay.amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {pay.is_voided ? (
                            <AccentBadge tone="gray">{extra.voidPay.badge}</AccentBadge>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setVoidTarget(pay)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <Ban className="h-3 w-3" />
                              {extra.voidPay.button}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* WhatsApp Message Log */}
          <div className="gym-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <MessageSquare className="h-4 w-4 text-purple-600" />
              <h2 className="text-base font-bold text-slate-900">{t.memberDetail.messageLog}</h2>
            </div>
            {messageLogs.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">{t.memberDetail.noMessages}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{t.memberDetail.colKind}</th>
                      <th className="px-4 py-3 font-semibold">{t.memberDetail.colMembership}</th>
                      <th className="px-4 py-3 font-semibold">{t.memberDetail.colSentAt}</th>
                      <th className="px-4 py-3 font-semibold">{t.memberDetail.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {messageLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {t.messageKinds[log.kind]}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500">
                          {log.membership_id ? `#${log.membership_id}` : '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTimeIST(log.sent_at, lang)}
                        </td>
                        <td className="px-4 py-3">
                          {log.status === 'sent' ? (
                            <AccentBadge tone="green">{t.memberDetail.msgSent}</AccentBadge>
                          ) : log.status === 'manual_opened' ? (
                            <AccentBadge tone="blue">{t.memberDetail.msgManualOpened}</AccentBadge>
                          ) : (
                            <AccentBadge tone="red">{t.memberDetail.msgFailed}</AccentBadge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {/* Change History Audit Log */}
          <div className="gym-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <FileClock className="h-4 w-4 text-slate-600" />
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'hi' ? 'बदलाव का इतिहास (Change History)' : 'Change History'}
              </h2>
            </div>
            {personChanges.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">
                {lang === 'hi' ? 'अभी कोई बदलाव दर्ज नहीं है।' : 'No edits recorded yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'समय (IST)' : 'Time (IST)'}</th>
                      <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'फ़ील्ड' : 'Field'}</th>
                      <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'पुराना' : 'Old'}</th>
                      <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'नया' : 'New'}</th>
                      <th className="px-4 py-3 font-semibold">{lang === 'hi' ? 'एडमिन' : 'Changed By'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {personChanges.map((chg) => (
                      <tr key={chg.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTimeIST(chg.changed_at, lang)}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                          {chg.field}
                        </td>
                        <td className="max-w-[160px] truncate px-4 py-3 text-slate-500">
                          {chg.old_value ?? '—'}
                        </td>
                        <td className="max-w-[160px] truncate px-4 py-3 font-medium text-emerald-700">
                          {chg.new_value ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {chg.changed_by}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <EditPersonDialog
        open={showEdit}
        person={person}
        onClose={() => setShowEdit(false)}
        onReload={() => {
          setShowEdit(false);
          router.refresh();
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

      <MakeMemberDialog
        open={showRenew}
        onClose={() => setShowRenew(false)}
        onSuccess={() => {
          showToast(t.makeMemberDialog.success);
          router.refresh();
        }}
        personId={person.id}
        personName={person.name}
        plans={plans}
        defaultStartDate={today}
        isRenewal={memberships.length > 0}
      />

      {latest && (
        <ExtendMembershipDialog
          open={showExtend}
          membershipId={latest.membership_id}
          personId={person.id}
          personName={person.name}
          currentEndDate={latest.end_date}
          onClose={() => setShowExtend(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      <CollectPaymentDialog
        open={showCollect}
        personId={person.id}
        personName={person.name}
        memberships={memberships}
        defaultDate={today}
        onClose={() => setShowCollect(false)}
        onSuccess={() => router.refresh()}
      />

      <DeactivateDialog
        open={showDeactivate}
        personId={person.id}
        personName={person.name}
        onClose={() => setShowDeactivate(false)}
        onSuccess={() => {
          showToast(formatTemplate(t.deactivateDialog.success, { name: person.name }));
          router.refresh();
        }}
      />

      {voidTarget && (
        <VoidPaymentDialog
          open={true}
          paymentId={voidTarget.id}
          amount={voidTarget.amount}
          onClose={() => setVoidTarget(null)}
          onSuccess={() => {
            showToast(extra.voidPay.success);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

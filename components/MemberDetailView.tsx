'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { formatDate, formatDateTimeIST, formatINR } from '@/lib/date';
import { formatTemplate } from '@/lib/i18n/messages';
import type {
  MemberSummary,
  MessageLog,
  Payment,
  PaymentMode,
  Person,
  Plan,
} from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { MakeMemberDialog } from './MakeMemberDialog';

export function MemberDetailView({
  person,
  memberships,
  payments,
  messageLogs,
  plans,
  today,
}: {
  person: Person;
  memberships: MemberSummary[];
  payments: Payment[];
  messageLogs: MessageLog[];
  plans: Plan[];
  today: string;
}) {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const [showRenew, setShowRenew] = useState(false);

  const [membershipId, setMembershipId] = useState<string>(
    memberships[0] ? String(memberships[0].membership_id) : '',
  );
  const [amount, setAmount] = useState('');
  const [paidOn, setPaidOn] = useState(today);
  const [mode, setMode] = useState<PaymentMode>('upi');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAddPayment(e: FormEvent) {
    e.preventDefault();
    if (!membershipId) return;
    setSaving(true);
    setNotice(null);
    setError(null);

    try {
      const res = await fetch(`/api/admin/members/${membershipId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, paid_on: paidOn, mode }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        errors?: Record<string, string>;
      };

      if (!res.ok) {
        const firstKey = data.errors ? Object.values(data.errors)[0] : undefined;
        setError((firstKey && t.fieldErrors[firstKey]) || t.common.errorGeneric);
        return;
      }

      setAmount('');
      setNotice(t.memberDetail.paymentAdded);
      router.refresh();
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/members" className="text-xs font-medium text-emerald-700 hover:underline">
            ← {t.memberDetail.backToMembers}
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{person.name}</h1>
          <p className="font-mono text-xs text-slate-500">{person.member_code}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowRenew(true)}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          {t.memberDetail.renewButton}
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            {t.memberDetail.personalDetails}
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">{t.memberDetail.status}</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{t.statuses[person.status]}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.memberDetail.mobile}</dt>
              <dd className="mt-0.5 text-slate-900">{person.mobile}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.memberDetail.dob}</dt>
              <dd className="mt-0.5 text-slate-900">{formatDate(person.dob, lang)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.memberDetail.address}</dt>
              <dd className="mt-0.5 text-slate-900">{person.address || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.memberDetail.language}</dt>
              <dd className="mt-0.5 text-slate-900">
                {person.language === 'hi' ? 'हिन्दी' : 'English'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.memberDetail.aadhaarLast4}</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {person.aadhaar_last4 ? `XXXX-XXXX-${person.aadhaar_last4}` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.memberDetail.consent}</dt>
              <dd className="mt-0.5 text-slate-900">
                {person.consent ? t.common.yes : t.common.no}
              </dd>
            </div>
          </dl>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              {t.memberDetail.membershipHistory}
            </h2>
            {memberships.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">{t.memberDetail.noMemberships}</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">#</th>
                      <th className="px-3 py-2 font-semibold">{t.membersPage.colPlan}</th>
                      <th className="px-3 py-2 font-semibold">{t.membersPage.colDates}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.membersPage.colFee}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.membersPage.colPaid}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.membersPage.colDue}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.membersPage.colDaysLeft}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memberships.map((m) => (
                      <tr key={m.membership_id}>
                        <td className="px-3 py-2 font-mono text-slate-500">#{m.membership_id}</td>
                        <td className="px-3 py-2 font-medium text-slate-900">{m.plan_name}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                          {formatDate(m.start_date, lang)} → {formatDate(m.end_date, lang)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-700">
                          {formatINR(m.total_fee)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-emerald-700">
                          {formatINR(m.paid)}
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-2 text-right font-medium ${
                            m.due > 0.004 ? 'text-rose-700' : 'text-slate-500'
                          }`}
                        >
                          {formatINR(m.due)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                          {m.days_left < 0
                            ? formatTemplate(t.common.expiredAgo, { n: Math.abs(m.days_left) })
                            : m.days_left === 0
                              ? t.common.endsToday
                              : formatTemplate(t.common.daysLeft, { n: m.days_left })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {memberships.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900">
                {t.memberDetail.addPaymentTitle}
              </h2>
              {error && (
                <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {error}
                </div>
              )}
              <form onSubmit={handleAddPayment} className="mt-3 grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    {t.memberDetail.selectMembership}
                  </label>
                  <select
                    value={membershipId}
                    onChange={(e) => setMembershipId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500"
                  >
                    {memberships.map((m) => (
                      <option key={m.membership_id} value={m.membership_id}>
                        #{m.membership_id} — {m.plan_name} ({formatINR(m.due)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    {t.memberDetail.amountLabel}
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    {t.memberDetail.paidOnLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={paidOn}
                    onChange={(e) => setPaidOn(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    {t.memberDetail.modeLabel}
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as PaymentMode)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500"
                  >
                    <option value="upi">{t.paymentModes.upi}</option>
                    <option value="cash">{t.paymentModes.cash}</option>
                    <option value="card">{t.paymentModes.card}</option>
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {saving ? t.memberDetail.addingPayment : t.memberDetail.addPaymentSubmit}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              {t.memberDetail.paymentHistory}
            </h2>
            {payments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">{t.memberDetail.noPayments}</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{t.memberDetail.paidOnLabel}</th>
                      <th className="px-3 py-2 font-semibold">{t.memberDetail.colMembership}</th>
                      <th className="px-3 py-2 font-semibold">{t.memberDetail.modeLabel}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.memberDetail.amountLabel}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((pay) => (
                      <tr key={pay.id}>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                          {formatDate(pay.paid_on, lang)}
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-500">
                          #{pay.membership_id}
                        </td>
                        <td className="px-3 py-2 uppercase text-slate-600">
                          {t.paymentModes[pay.mode]}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-emerald-700">
                          {formatINR(pay.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">{t.memberDetail.messageLog}</h2>
            {messageLogs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">{t.memberDetail.noMessages}</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{t.memberDetail.colKind}</th>
                      <th className="px-3 py-2 font-semibold">{t.memberDetail.colMembership}</th>
                      <th className="px-3 py-2 font-semibold">{t.memberDetail.colSentAt}</th>
                      <th className="px-3 py-2 font-semibold">{t.memberDetail.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {messageLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-3 py-2 font-medium text-slate-800">
                          {t.messageKinds[log.kind]}
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-500">
                          {log.membership_id ? `#${log.membership_id}` : '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                          {formatDateTimeIST(log.sent_at, lang)}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 font-medium ${
                              log.status === 'sent'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {log.status === 'sent'
                              ? t.memberDetail.msgSent
                              : t.memberDetail.msgFailed}
                          </span>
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

      <MakeMemberDialog
        open={showRenew}
        onClose={() => setShowRenew(false)}
        onSuccess={() => {
          setNotice(t.makeMemberDialog.success);
          router.refresh();
        }}
        personId={person.id}
        personName={person.name}
        plans={plans}
        defaultStartDate={today}
        isRenewal={memberships.length > 0}
      />
    </div>
  );
}

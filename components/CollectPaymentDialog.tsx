'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, IndianRupee, X } from 'lucide-react';
import { formatINR } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import { formatTemplate } from '@/lib/i18n/messages';
import type { MemberSummary, PaymentMode } from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { WhatsAppButton } from './WhatsAppButton';

export function CollectPaymentDialog({
  open,
  personId,
  personName,
  memberships,
  defaultDate,
  onClose,
  onSuccess,
}: {
  open: boolean;
  personId: string;
  personName: string;
  memberships: MemberSummary[];
  defaultDate: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { lang, t } = useLanguage();
  const tx = getExtraMessages(lang).collect;

  // Prefer memberships with due > 0, oldest first (by start_date, then id).
  const dueMemberships = useMemo(
    () =>
      [...memberships]
        .filter((m) => m.due > 0.004)
        .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.membership_id - b.membership_id),
    [memberships],
  );

  const [selectedId, setSelectedId] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [paidOn, setPaidOn] = useState(defaultDate);
  const [mode, setMode] = useState<PaymentMode>('upi');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    membershipId: number;
    message: string;
    waLink: string;
    due: number;
  } | null>(null);

  useEffect(() => {
    if (open) {
      const initial = dueMemberships[0] ?? memberships[0];
      setSelectedId(initial ? String(initial.membership_id) : '');
      setAmount(initial && initial.due > 0.004 ? String(initial.due) : '');
      setPaidOn(defaultDate);
      setMode('upi');
      setNote('');
      setError(null);
      setReceipt(null);
    }
  }, [open, dueMemberships, memberships, defaultDate]);

  const activeMem = useMemo(
    () => memberships.find((m) => String(m.membership_id) === selectedId) ?? null,
    [memberships, selectedId],
  );

  if (!open) return null;

  function handleSelectMembership(nextId: string) {
    setSelectedId(nextId);
    const next = memberships.find((m) => String(m.membership_id) === nextId);
    if (next && next.due > 0.004) {
      setAmount(String(next.due));
    } else {
      setAmount('');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedId || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/members/${selectedId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          paid_on: paidOn,
          mode,
          note,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        errors?: Record<string, string>;
        message?: string;
        wa_link?: string;
        due?: number;
      };
      if (!res.ok) {
        const firstKey = data.errors ? Object.values(data.errors)[0] : undefined;
        setError((firstKey && t.fieldErrors[firstKey]) || t.common.errorGeneric);
        return;
      }

      setReceipt({
        membershipId: Number(selectedId),
        message: data.message ?? '',
        waLink: data.wa_link ?? '',
        due: Number(data.due ?? 0),
      });
      onSuccess();
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
              <IndianRupee className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{tx.title}</h2>
              <p className="text-sm font-medium text-orange-700">{personName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {receipt ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <h3 className="mt-2 text-base font-bold text-emerald-950">{tx.receiptTitle}</h3>
              <p className="mt-1 text-xs text-emerald-900">
                {receipt.due <= 0.004 ? tx.fullCleared : tx.receiptSubtitle}
              </p>
            </div>

            {receipt.message && (
              <p className="whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                {receipt.message}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={onClose} className="gym-btn-secondary px-4 py-2 text-sm">
                {t.common.close}
              </button>
              {receipt.waLink && (
                <WhatsAppButton
                  href={receipt.waLink}
                  personId={personId}
                  membershipId={receipt.membershipId}
                  kind="payment_received"
                  label={tx.sendReceipt}
                />
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-xs text-slate-500">{tx.subtitle}</p>
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {tx.membershipLabel}
              </label>
              <select
                value={selectedId}
                onChange={(e) => handleSelectMembership(e.target.value)}
                required
                className="gym-input mt-1"
              >
                {(dueMemberships.length > 0 ? dueMemberships : memberships).map((m) => (
                  <option key={m.membership_id} value={m.membership_id}>
                    #{m.membership_id} — {m.plan_name} (Due {formatINR(Math.max(0, m.due))})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">{tx.amountLabel}</label>
                <input
                  type="number"
                  min="0.01"
                  max={activeMem ? Math.max(0.01, activeMem.due) : undefined}
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="gym-input mt-1"
                />
                {activeMem && activeMem.due > 0.004 && (
                  <p className="mt-1 text-[11px] font-medium text-orange-700">
                    {formatTemplate(tx.maxHint, { max: formatINR(activeMem.due) })}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">{tx.dateLabel}</label>
                <input
                  type="date"
                  required
                  value={paidOn}
                  onChange={(e) => setPaidOn(e.target.value)}
                  className="gym-input mt-1"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">{tx.modeLabel}</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as PaymentMode)}
                className="gym-input mt-1"
              >
                <option value="upi">{t.paymentModes.upi}</option>
                <option value="cash">{t.paymentModes.cash}</option>
                <option value="card">{t.paymentModes.card}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">{tx.noteLabel}</label>
              <input
                type="text"
                maxLength={300}
                placeholder={tx.notePlaceholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="gym-input mt-1"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="gym-btn-secondary px-4 py-2 text-sm">
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || !activeMem || activeMem.due <= 0.004}
                className="gym-btn-primary px-4 py-2 text-sm disabled:opacity-60"
              >
                {submitting ? tx.submitting : tx.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

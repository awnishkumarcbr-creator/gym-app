'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { addMonthsClamped, formatDate, formatINR, isValidDateString } from '@/lib/date';
import type { PaymentMode, Plan } from '@/lib/types';
import { useLanguage } from './LanguageProvider';

export function MakeMemberDialog({
  open,
  onClose,
  onSuccess,
  personId,
  personName,
  plans,
  defaultStartDate,
  isRenewal = false,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  personId: string;
  personName: string;
  plans: Plan[];
  defaultStartDate: string;
  isRenewal?: boolean;
}) {
  const { lang, t } = useLanguage();
  const [planId, setPlanId] = useState<string>(plans[0] ? String(plans[0].id) : '');
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [totalFee, setTotalFee] = useState(plans[0] ? String(plans[0].fee) : '0');
  const [firstPayment, setFirstPayment] = useState(plans[0] ? String(plans[0].fee) : '0');
  const [mode, setMode] = useState<PaymentMode>('upi');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const initialPlan = plans[0];
      setPlanId(initialPlan ? String(initialPlan.id) : '');
      setStartDate(defaultStartDate);
      setTotalFee(initialPlan ? String(initialPlan.fee) : '0');
      setFirstPayment(initialPlan ? String(initialPlan.fee) : '0');
      setMode('upi');
      setError(null);
    }
  }, [open, plans, defaultStartDate]);

  const selectedPlan = useMemo(
    () => plans.find((p) => String(p.id) === planId) ?? null,
    [plans, planId],
  );

  const endDatePreview = useMemo(() => {
    if (!selectedPlan || !isValidDateString(startDate)) return null;
    return addMonthsClamped(startDate, selectedPlan.months);
  }, [selectedPlan, startDate]);

  const duePreview = useMemo(() => {
    const total = Number(totalFee);
    const paid = Number(firstPayment);
    if (!Number.isFinite(total) || !Number.isFinite(paid)) return 0;
    return Math.max(0, total - paid);
  }, [totalFee, firstPayment]);

  if (!open) return null;

  function handlePlanChange(nextId: string) {
    setPlanId(nextId);
    const nextPlan = plans.find((p) => String(p.id) === nextId);
    if (nextPlan) {
      setTotalFee(String(nextPlan.fee));
      setFirstPayment(String(nextPlan.fee));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/people/${personId}/make-member`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan_id: Number(planId),
          start_date: startDate,
          total_fee: totalFee,
          first_payment: firstPayment === '' ? 0 : firstPayment,
          mode,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        errors?: Record<string, string>;
      };

      if (!res.ok) {
        const firstKey = data.errors ? Object.values(data.errors)[0] : undefined;
        setError((firstKey && t.fieldErrors[firstKey]) || t.common.errorGeneric);
        return;
      }

      onSuccess();
      onClose();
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
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isRenewal ? t.makeMemberDialog.renewTitle : t.makeMemberDialog.title}
            </h2>
            <p className="text-sm font-medium text-emerald-700">{personName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {plans.length === 0 ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p>{t.makeMemberDialog.noPlans}</p>
            <Link
              href="/admin/plans"
              className="mt-2 inline-block font-semibold text-amber-800 underline"
            >
              {t.dashboard.managePlans}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-xs text-slate-500">{t.makeMemberDialog.subtitle}</p>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {t.makeMemberDialog.planLabel}
              </label>
              <select
                value={planId}
                onChange={(e) => handlePlanChange(e.target.value)}
                required
                className="gym-input mt-1"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.months}{' '}
                    {p.months === 1 ? t.common.monthSingular : t.common.monthPlural}) —{' '}
                    {formatINR(p.fee)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {t.makeMemberDialog.startDateLabel}
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="gym-input mt-1"
                />
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <p className="text-xs font-medium text-slate-500">
                  {t.makeMemberDialog.endDatePreview}
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {endDatePreview ? formatDate(endDatePreview, lang) : '—'}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {t.makeMemberDialog.totalFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={totalFee}
                  onChange={(e) => setTotalFee(e.target.value)}
                  className="gym-input mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {t.makeMemberDialog.firstPaymentLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={firstPayment}
                  onChange={(e) => setFirstPayment(e.target.value)}
                  className="gym-input mt-1"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {t.makeMemberDialog.modeLabel}
                </label>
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
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <p className="text-xs font-medium text-slate-500">
                  {t.makeMemberDialog.duePreview}
                </p>
                <p
                  className={`mt-0.5 text-sm font-bold ${
                    duePreview > 0 ? 'text-orange-700' : 'text-emerald-700'
                  }`}
                >
                  {formatINR(duePreview)}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="gym-btn-secondary px-4 py-2 text-sm"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="gym-btn-primary px-4 py-2 text-sm disabled:opacity-60"
              >
                {submitting
                  ? t.makeMemberDialog.submitting
                  : isRenewal
                    ? t.makeMemberDialog.renewSubmit
                    : t.makeMemberDialog.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Ban, X } from 'lucide-react';
import { formatINR } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import { formatTemplate } from '@/lib/i18n/messages';
import { useLanguage } from './LanguageProvider';

export function VoidPaymentDialog({
  open,
  paymentId,
  amount,
  onClose,
  onSuccess,
}: {
  open: boolean;
  paymentId: number;
  amount: number;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { lang, t } = useLanguage();
  const tx = getExtraMessages(lang).voidPay;

  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  async function handleConfirm(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/void`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) {
        setError(t.common.errorGeneric);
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
          <div className="flex items-start gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <Ban className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{tx.title}</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {formatTemplate(tx.subtitle, { amount: formatINR(amount) })}
              </p>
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

        <form onSubmit={handleConfirm} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700">{tx.reasonLabel}</label>
            <input
              type="text"
              maxLength={300}
              placeholder={tx.reasonPlaceholder}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="gym-input mt-1"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="gym-btn-secondary px-4 py-2 text-sm">
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? tx.submitting : tx.confirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

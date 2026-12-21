'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { formatTemplate } from '@/lib/i18n/messages';
import { useLanguage } from './LanguageProvider';

export function DeactivateDialog({
  open,
  personId,
  personName,
  onClose,
  onSuccess,
}: {
  open: boolean;
  personId: string;
  personName: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useLanguage();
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
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/people/${personId}/deactivate`, {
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
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {t.deactivateDialog.title}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {formatTemplate(t.deactivateDialog.subtitle, { name: personName })}
              </p>
            </div>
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

        <form onSubmit={handleConfirm} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="deactivate-reason" className="block text-sm font-medium text-slate-700">
              {t.deactivateDialog.reasonLabel}
            </label>
            <textarea
              id="deactivate-reason"
              rows={2}
              maxLength={300}
              placeholder={t.deactivateDialog.reasonPlaceholder}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="gym-input mt-1"
            />
          </div>

          <div className="flex justify-end gap-2">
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
              className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? t.deactivateDialog.submitting : t.deactivateDialog.confirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

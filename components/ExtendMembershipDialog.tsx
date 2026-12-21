'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarPlus, CheckCircle2, X } from 'lucide-react';
import { addDays, formatDate } from '@/lib/date';
import { getExtraMessages } from '@/lib/i18n/extra';
import { formatTemplate } from '@/lib/i18n/messages';
import { useLanguage } from './LanguageProvider';
import { WhatsAppButton } from './WhatsAppButton';

const QUICK_DAYS = [5, 7, 10, 15, 30];

export function ExtendMembershipDialog({
  open,
  membershipId,
  personId,
  personName,
  currentEndDate,
  onClose,
  onSuccess,
}: {
  open: boolean;
  membershipId: number;
  personId: string;
  personName: string;
  currentEndDate: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { lang, t } = useLanguage();
  const tx = getExtraMessages(lang).extend;

  const [days, setDays] = useState<string>('7');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ days: number; newEndDate: string; message: string; waLink: string } | null>(null);

  useEffect(() => {
    if (open) {
      setDays('7');
      setReason('');
      setError(null);
      setDone(null);
    }
  }, [open]);

  const parsedDays = Number(days);
  const previewEndDate = useMemo(() => {
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) return null;
    return addDays(currentEndDate, parsedDays);
  }, [currentEndDate, parsedDays]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/members/${membershipId}/extend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: parsedDays, reason }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        errors?: Record<string, string>;
        extension?: { days: number; new_end_date: string };
        message?: string;
        wa_link?: string;
      };
      if (!res.ok || !data.extension) {
        const firstKey = data.errors ? Object.values(data.errors)[0] : undefined;
        setError((firstKey && t.fieldErrors[firstKey]) || t.common.errorGeneric);
        return;
      }

      setDone({
        days: data.extension.days,
        newEndDate: data.extension.new_end_date,
        message: data.message ?? '',
        waLink: data.wa_link ?? '',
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
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <CalendarPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{tx.title}</h2>
              <p className="text-sm font-medium text-blue-700">{personName}</p>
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

        {done ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <h3 className="mt-2 text-base font-bold text-emerald-950">{tx.successTitle}</h3>
              <p className="mt-1 text-xs text-emerald-900">
                {formatTemplate(tx.successBody, {
                  days: done.days,
                  date: formatDate(done.newEndDate, lang),
                })}
              </p>
            </div>

            {done.message && (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                {done.message}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={onClose} className="gym-btn-secondary px-4 py-2 text-sm">
                {t.common.close}
              </button>
              {done.waLink && (
                <WhatsAppButton
                  href={done.waLink}
                  personId={personId}
                  membershipId={membershipId}
                  kind="membership_extended"
                  label={tx.sendWhatsApp}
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
              <p className="text-xs font-semibold text-slate-600">{tx.quickDays}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(String(d))}
                    className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      days === String(d)
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    +{d}d
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">{tx.customDays}</label>
              <input
                type="number"
                min="1"
                max="365"
                required
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="gym-input mt-1"
              />
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
              <p className="text-xs font-medium text-blue-700">{tx.preview}</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {formatDate(currentEndDate, lang)} →{' '}
                <span className="text-emerald-700">
                  {previewEndDate ? formatDate(previewEndDate, lang) : '—'}
                </span>
              </p>
            </div>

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

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="gym-btn-secondary px-4 py-2 text-sm">
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || !previewEndDate}
                className="gym-btn-primary px-4 py-2 text-sm disabled:opacity-60"
              >
                {submitting ? tx.saving : tx.confirm}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

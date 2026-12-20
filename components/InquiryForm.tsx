'use client';

import { useState, type FormEvent } from 'react';
import { formatTemplate } from '@/lib/i18n/messages';
import type { Lang } from '@/lib/types';
import { useLanguage } from './LanguageProvider';

type InquiryFormProps = {
  mode: 'public' | 'admin';
  onAdminCreated?: () => void;
};

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'success'; memberCode: string | null }
  | { kind: 'duplicate' }
  | { kind: 'error'; message: string };

export function InquiryForm({ mode, onAdminCreated }: InquiryFormProps) {
  const { lang, t, gymName } = useLanguage();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [preferredLang, setPreferredLang] = useState<Lang>(lang);
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot (public form only)

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  const resetForm = () => {
    setName('');
    setMobile('');
    setDob('');
    setAddress('');
    setPreferredLang(lang);
    setAadhaarLast4('');
    setConsent(false);
    setWebsite('');
    setFieldErrors({});
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setState({ kind: 'idle' });

    const endpoint = mode === 'public' ? '/api/inquiry' : '/api/admin/inquiries';
    const payload = {
      name,
      mobile,
      dob,
      address,
      language: preferredLang,
      aadhaar_last4: aadhaarLast4.trim(),
      consent,
      ...(mode === 'public' ? { website } : {}),
    };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        duplicate?: boolean;
        member_code?: string | null;
        error?: string;
        errors?: Record<string, string>;
      };

      if (res.status === 429) {
        setState({ kind: 'error', message: t.inquiry.rateLimited });
        return;
      }

      if (res.status === 409 && data.error === 'duplicate_mobile') {
        setState({ kind: 'duplicate' });
        return;
      }

      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setState({ kind: 'error', message: t.common.errorGeneric });
        return;
      }

      if (data.duplicate) {
        setState({ kind: 'duplicate' });
        return;
      }

      if (mode === 'admin') {
        resetForm();
        setState({ kind: 'success', memberCode: null });
        onAdminCreated?.();
      } else {
        setState({ kind: 'success', memberCode: data.member_code ?? null });
      }
    } catch {
      setState({ kind: 'error', message: t.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  }

  if (mode === 'public' && state.kind === 'success') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-2xl text-white">
          ✓
        </div>
        <h2 className="text-xl font-semibold text-emerald-950">{t.inquiry.thankYouTitle}</h2>
        <p className="mt-2 text-sm text-emerald-900">{t.inquiry.thankYouBody}</p>
        {state.memberCode && (
          <p className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-emerald-800 shadow-xs">
            {t.inquiry.thankYouCode}: {state.memberCode}
          </p>
        )}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setState({ kind: 'idle' });
            }}
            className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
          >
            {t.inquiry.submitAnother}
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'public' && state.kind === 'duplicate') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-2xl text-white">
          !
        </div>
        <h2 className="text-xl font-semibold text-amber-950">{t.inquiry.duplicateTitle}</h2>
        <p className="mt-2 text-sm text-amber-900">{t.inquiry.duplicateBody}</p>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setState({ kind: 'idle' });
            }}
            className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
          >
            {t.inquiry.submitAnother}
          </button>
        </div>
      </div>
    );
  }

  const errText = (key: string) =>
    fieldErrors[key] ? t.fieldErrors[fieldErrors[key]] ?? fieldErrors[key] : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {mode === 'public' && (
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
      )}

      {state.kind === 'error' && Object.keys(fieldErrors).length === 0 && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {state.message}
        </div>
      )}
      {mode === 'admin' && state.kind === 'duplicate' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
          {t.inquiriesPage.duplicateAdmin}
        </div>
      )}
      {mode === 'admin' && state.kind === 'success' && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
          {t.inquiriesPage.inquiryCreated}
        </div>
      )}

      <div>
        <label htmlFor="inq-name" className="block text-sm font-medium text-slate-700">
          {t.inquiry.nameLabel} <span className="text-rose-500">*</span>
        </label>
        <input
          id="inq-name"
          type="text"
          required
          autoComplete="name"
          placeholder={t.inquiry.namePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
        {errText('name') && <p className="mt-1 text-xs text-rose-600">{errText('name')}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="inq-mobile" className="block text-sm font-medium text-slate-700">
            {t.inquiry.mobileLabel} <span className="text-rose-500">*</span>
          </label>
          <input
            id="inq-mobile"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            placeholder={t.inquiry.mobilePlaceholder}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
          <p className="mt-1 text-xs text-slate-500">{t.inquiry.mobileHint}</p>
          {errText('mobile') && <p className="mt-1 text-xs text-rose-600">{errText('mobile')}</p>}
        </div>

        <div>
          <label htmlFor="inq-dob" className="block text-sm font-medium text-slate-700">
            {t.inquiry.dobLabel} <span className="text-rose-500">*</span>
          </label>
          <input
            id="inq-dob"
            type="date"
            required
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
          {errText('dob') && <p className="mt-1 text-xs text-rose-600">{errText('dob')}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="inq-address" className="block text-sm font-medium text-slate-700">
          {t.inquiry.addressLabel} <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="inq-address"
          rows={2}
          required
          placeholder={t.inquiry.addressPlaceholder}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
        {errText('address') && <p className="mt-1 text-xs text-rose-600">{errText('address')}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="inq-lang" className="block text-sm font-medium text-slate-700">
            {t.inquiry.languageLabel}
          </label>
          <select
            id="inq-lang"
            value={preferredLang}
            onChange={(e) => setPreferredLang(e.target.value as Lang)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="en">{t.inquiry.languageEn}</option>
            <option value="hi">{t.inquiry.languageHi}</option>
          </select>
          {errText('language') && <p className="mt-1 text-xs text-rose-600">{errText('language')}</p>}
        </div>

        <div>
          <label htmlFor="inq-aadhaar" className="block text-sm font-medium text-slate-700">
            {t.inquiry.aadhaarLabel}
          </label>
          <input
            id="inq-aadhaar"
            type="text"
            inputMode="numeric"
            maxLength={12}
            placeholder={t.inquiry.aadhaarPlaceholder}
            value={aadhaarLast4}
            onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, ''))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
          <p className="mt-1 text-xs text-slate-500">{t.inquiry.aadhaarHint}</p>
          {errText('aadhaar_last4') && (
            <p className="mt-1 text-xs text-rose-600">{errText('aadhaar_last4')}</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-slate-700">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>
            {t.inquiry.consentText} <span className="text-rose-500">*</span>
          </span>
        </label>
        {errText('consent') && <p className="mt-1.5 text-xs text-rose-600">{errText('consent')}</p>}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? t.inquiry.submitting : t.inquiry.submit}
      </button>

      {mode === 'public' && (
        <p className="text-center text-xs text-slate-500">
          {formatTemplate(t.inquiry.privacyNote, { gym: gymName })}
        </p>
      )}
    </form>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { formatTemplate } from '@/lib/i18n/messages';
import type { Lang } from '@/lib/types';
import { useLanguage } from './LanguageProvider';

export type DuplicateInactiveInfo = {
  person_id: string;
  name: string;
};

type InquiryFormProps = {
  mode: 'public' | 'admin';
  otpEnabled?: boolean;
  onAdminCreated?: () => void;
  onDuplicateInactive?: (info: DuplicateInactiveInfo) => void;
};

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'success'; memberCode: string | null }
  | { kind: 'duplicate'; inactive: boolean }
  | { kind: 'error'; message: string };

export function InquiryForm({
  mode,
  otpEnabled = false,
  onAdminCreated,
  onDuplicateInactive,
}: InquiryFormProps) {
  const { lang, t, gymName } = useLanguage();
  const useOtp = mode === 'public' && otpEnabled;

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [preferredLang, setPreferredLang] = useState<Lang>(lang);
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot (public form only)

  // Two-step OTP state (only used when mode === 'public' && otpEnabled === true)
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [otpCode, setOtpCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpInfo, setOtpInfo] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendTimer]);

  const resetForm = () => {
    setName('');
    setMobile('');
    setDob('');
    setAddress('');
    setPreferredLang(lang);
    setAadhaarLast4('');
    setConsent(false);
    setWebsite('');
    setStep('details');
    setOtpCode('');
    setResendTimer(0);
    setOtpInfo(null);
    setFieldErrors({});
  };

  function validateClientDetails(): boolean {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = 'name_length';
    if (!mobile.trim()) errs.mobile = 'mobile_invalid';
    if (!dob.trim()) errs.dob = 'dob_required';
    if (address.trim().length < 5) errs.address = 'address_length';
    if (aadhaarLast4.trim() && !/^\d{4}$/.test(aadhaarLast4.trim())) {
      errs.aadhaar_last4 = 'aadhaar_invalid';
    }
    if (!consent) errs.consent = 'consent_required';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function mapOtpError(code?: string, extra?: { attempts_left?: number; retry_after?: number }) {
    switch (code) {
      case 'otp_wrong':
        return formatTemplate(t.inquiry.otpWrong, { n: extra?.attempts_left ?? 0 });
      case 'otp_expired':
        return t.inquiry.otpExpired;
      case 'otp_attempts_exceeded':
        return t.inquiry.otpAttemptsExceeded;
      case 'otp_cooldown':
        return formatTemplate(t.inquiry.otpCooldown, { n: extra?.retry_after ?? 45 });
      case 'otp_hourly_limit':
        return t.inquiry.otpHourlyLimit;
      case 'otp_required':
        return t.inquiry.otpRequired;
      case 'mobile_invalid':
        return t.fieldErrors.mobile_invalid;
      case 'otp_send_failed':
        return t.inquiry.otpSendFailed;
      default:
        return t.common.errorGeneric;
    }
  }

  async function requestOtp(): Promise<boolean> {
    setOtpBusy(true);
    setOtpInfo(null);
    setState({ kind: 'idle' });
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, language: preferredLang }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        resend_after?: number;
        retry_after?: number;
      };
      if (!res.ok) {
        if (data.error === 'otp_cooldown' && data.retry_after) {
          setResendTimer(data.retry_after);
        }
        setState({ kind: 'error', message: mapOtpError(data.error, data) });
        return false;
      }
      setResendTimer(data.resend_after ?? 45);
      setOtpInfo(t.inquiry.otpSent);
      setStep('otp');
      return true;
    } catch {
      setState({ kind: 'error', message: t.common.errorGeneric });
      return false;
    } finally {
      setOtpBusy(false);
    }
  }

  async function submitInquiry(otpToken?: string) {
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
      ...(otpToken ? { otp_token: otpToken } : {}),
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
        inactive?: boolean;
        person_id?: string;
        name?: string;
        member_code?: string | null;
        error?: string;
        errors?: Record<string, string>;
      };

      if (res.status === 429) {
        setState({ kind: 'error', message: t.inquiry.rateLimited });
        return;
      }

      if (res.status === 409 && data.error === 'duplicate_inactive' && data.person_id) {
        onDuplicateInactive?.({ person_id: data.person_id, name: data.name ?? name });
        setState({ kind: 'duplicate', inactive: true });
        return;
      }

      if (res.status === 409 && data.error === 'duplicate_mobile') {
        setState({ kind: 'duplicate', inactive: false });
        return;
      }

      if (res.status === 403 && data.error === 'otp_required') {
        setStep('otp');
        setState({ kind: 'error', message: t.inquiry.otpRequired });
        return;
      }

      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setState({ kind: 'error', message: t.common.errorGeneric });
        return;
      }

      if (data.duplicate) {
        setState({ kind: 'duplicate', inactive: Boolean(data.inactive) });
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

  async function handleDetailsSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!consent) {
      setFieldErrors((prev) => ({ ...prev, consent: 'consent_required' }));
      return;
    }
    if (useOtp) {
      if (!validateClientDetails()) return;
      await requestOtp();
      return;
    }
    await submitInquiry();
  }

  async function handleVerifyAndSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setState({ kind: 'idle' });
    setOtpInfo(null);

    try {
      const verifyRes = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, code: otpCode.trim() }),
      });
      const verifyData = (await verifyRes.json().catch(() => ({}))) as {
        ok?: boolean;
        otp_token?: string;
        error?: string;
        attempts_left?: number;
      };
      if (!verifyRes.ok || !verifyData.otp_token) {
        setState({
          kind: 'error',
          message: mapOtpError(verifyData.error, { attempts_left: verifyData.attempts_left }),
        });
        setSubmitting(false);
        return;
      }
      await submitInquiry(verifyData.otp_token);
    } catch {
      setState({ kind: 'error', message: t.common.errorGeneric });
      setSubmitting(false);
    }
  }

  if (mode === 'public' && state.kind === 'success') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-emerald-950">{t.inquiry.thankYouTitle}</h2>
        <p className="mt-2 text-sm text-emerald-900">{t.inquiry.thankYouBody}</p>
        {state.memberCode && (
          <p className="mt-4 inline-block rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-800 shadow-xs">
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
            className="gym-btn-secondary px-4 py-2.5 text-sm"
          >
            {t.inquiry.submitAnother}
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'public' && state.kind === 'duplicate') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-amber-950">
          {state.inactive ? t.inquiry.duplicateInactiveTitle : t.inquiry.duplicateTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-amber-900">
          {state.inactive ? t.inquiry.duplicateInactiveBody : t.inquiry.duplicateBody}
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setState({ kind: 'idle' });
            }}
            className="gym-btn-secondary px-4 py-2.5 text-sm"
          >
            {t.inquiry.submitAnother}
          </button>
        </div>
      </div>
    );
  }

  if (useOtp && step === 'otp') {
    return (
      <form onSubmit={handleVerifyAndSubmit} className="space-y-5" noValidate>
        <div className="flex items-center gap-2.5 text-emerald-700">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">{t.inquiry.sectionVerify}</h2>
            <p className="text-xs text-slate-500">{t.inquiry.otpHint}</p>
          </div>
        </div>

        {otpInfo && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            {otpInfo}
          </div>
        )}
        {state.kind === 'error' && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {state.message}
          </div>
        )}

        <div>
          <label htmlFor="otp-code" className="block text-sm font-medium text-slate-700">
            {t.inquiry.otpLabel}
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            placeholder={t.inquiry.otpPlaceholder}
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="gym-input mt-1 text-center font-mono text-xl tracking-[0.4em]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || otpCode.length !== 6}
          className="gym-btn-primary w-full py-3.5 text-sm disabled:opacity-60"
        >
          {submitting ? t.inquiry.verifyingOtp : t.inquiry.verifyAndSubmit}
        </button>

        <div className="flex items-center justify-between gap-3 pt-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setStep('details');
              setOtpCode('');
              setState({ kind: 'idle' });
            }}
            className="font-semibold text-slate-600 hover:text-slate-900 hover:underline"
          >
            ← {t.inquiry.editDetails}
          </button>

          <button
            type="button"
            disabled={resendTimer > 0 || otpBusy}
            onClick={() => void requestOtp()}
            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${otpBusy ? 'animate-spin' : ''}`} />
            {resendTimer > 0
              ? formatTemplate(t.inquiry.resendIn, { n: resendTimer })
              : t.inquiry.resendOtp}
          </button>
        </div>
      </form>
    );
  }

  const errText = (key: string) =>
    fieldErrors[key] ? t.fieldErrors[fieldErrors[key]] ?? fieldErrors[key] : null;

  return (
    <form onSubmit={handleDetailsSubmit} className="space-y-6" noValidate>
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
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
          {state.message}
        </div>
      )}
      {mode === 'admin' && state.kind === 'duplicate' && !state.inactive && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-amber-900">
          {t.inquiriesPage.duplicateAdmin}
        </div>
      )}
      {mode === 'admin' && state.kind === 'success' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-900">
          {t.inquiriesPage.inquiryCreated}
        </div>
      )}

      {/* Section 1: Personal Details */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
            <User className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-bold text-slate-800">{t.inquiry.sectionPersonal}</h2>
        </div>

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
            className="gym-input mt-1"
          />
          {errText('name') && <p className="mt-1 text-xs font-medium text-rose-600">{errText('name')}</p>}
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
            className="gym-input mt-1"
          />
          {errText('dob') && <p className="mt-1 text-xs font-medium text-rose-600">{errText('dob')}</p>}
        </div>
      </section>

      {/* Section 2: Contact & Preferences */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
            <Phone className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-bold text-slate-800">{t.inquiry.sectionContact}</h2>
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
              className="gym-input mt-1"
            />
            <p className="mt-1 text-xs text-slate-500">{t.inquiry.mobileHint}</p>
            {errText('mobile') && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errText('mobile')}</p>
            )}
          </div>

          <div>
            <label htmlFor="inq-lang" className="block text-sm font-medium text-slate-700">
              {t.inquiry.languageLabel}
            </label>
            <select
              id="inq-lang"
              value={preferredLang}
              onChange={(e) => setPreferredLang(e.target.value as Lang)}
              className="gym-input mt-1"
            >
              <option value="en">{t.inquiry.languageEn}</option>
              <option value="hi">{t.inquiry.languageHi}</option>
            </select>
            {errText('language') && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errText('language')}</p>
            )}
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
            className="gym-input mt-1"
          />
          {errText('address') && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errText('address')}</p>
          )}
        </div>
      </section>

      {/* Section 3: Privacy & Consent */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-bold text-slate-800">{t.inquiry.sectionConsent}</h2>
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
            className="gym-input mt-1 font-mono"
          />
          <p className="mt-1 text-xs text-slate-500">{t.inquiry.aadhaarHint}</p>
          {errText('aadhaar_last4') && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errText('aadhaar_last4')}</p>
          )}
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
          <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-slate-700">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked) {
                  setFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.consent;
                    return next;
                  });
                }
              }}
              className="mt-0.5 h-5 w-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              {mode === 'admin' ? (
                <>
                  {lang === 'hi'
                    ? 'सदस्य ने स्वयं मिलकर नियम और शर्तों पर सहमति दी है।'
                    : 'Member agreed to the terms in person.'}{' '}
                  <Link
                    href="/terms"
                    target="_blank"
                    rel="noopener"
                    className="font-semibold text-emerald-700 underline hover:text-emerald-800"
                  >
                    {lang === 'hi' ? 'नियम पढ़ें' : 'View Terms'}
                  </Link>
                </>
              ) : (
                <>
                  {lang === 'hi'
                    ? 'मैं '
                    : 'I have read and agree to the '}
                  <Link
                    href="/terms"
                    target="_blank"
                    rel="noopener"
                    className="font-semibold text-emerald-700 underline hover:text-emerald-800"
                  >
                    {lang === 'hi' ? 'नियम, शर्तें और गोपनीयता नीति' : 'Terms & Privacy Policy'}
                  </Link>
                  {lang === 'hi' ? ' से सहमत हूँ। ' : '. '}
                  {t.inquiry.consentText}
                </>
              )}{' '}
              <span className="text-rose-500">*</span>
            </span>
          </label>
          {errText('consent') && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{errText('consent')}</p>
          )}
        </div>
      </section>

      <button
        type="submit"
        disabled={submitting || otpBusy || !consent}
        className="gym-btn-primary w-full py-3.5 text-base disabled:cursor-not-allowed disabled:opacity-50"
      >
        {useOtp
          ? otpBusy
            ? t.inquiry.sendingOtp
            : t.inquiry.sendOtp
          : submitting
            ? t.inquiry.submitting
            : t.inquiry.submit}
      </button>

      {mode === 'public' && (
        <p className="text-center text-xs text-slate-500">
          {formatTemplate(t.inquiry.privacyNote, { gym: gymName })}
        </p>
      )}
    </form>
  );
}

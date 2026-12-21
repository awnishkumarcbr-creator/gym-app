'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { GymLogo } from './GymLogo';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function ResetPasswordForm({
  token,
  tokenValid,
}: {
  token: string;
  tokenValid: boolean;
}) {
  const { lang, gymName, settings } = useLanguage();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const c = {
    en: {
      title: 'Reset Password',
      subtitle: 'Choose a strong new password (at least 10 characters).',
      invalidTitle: 'Invalid or Expired Link',
      invalidBody: 'This password reset link is invalid, already used, or has expired. Please request a new one.',
      newLabel: 'New Password (min 10 chars)',
      confirmLabel: 'Confirm New Password',
      show: 'Show password',
      hide: 'Hide password',
      submit: 'Save New Password',
      submitting: 'Saving...',
      doneTitle: 'Password Updated!',
      doneBody: 'You can now sign in with your new password.',
      goLogin: 'Go to Login',
      requestNew: 'Request new link',
      tooShort: 'Password must be at least 10 characters long.',
      mismatch: 'Passwords do not match.',
      expired: 'This reset link has expired or was already used.',
      generic: 'Could not reset password. Please try again.',
    },
    hi: {
      title: 'नया पासवर्ड सेट करें',
      subtitle: 'एक मजबूत नया पासवर्ड चुनें (कम से कम 10 अक्षर)।',
      invalidTitle: 'लिंक अमान्य या समाप्त हो गया है',
      invalidBody: 'यह रीसेट लिंक अमान्य है, उपयोग किया जा चुका है या समाप्त हो गया है। कृपया नया लिंक मँगवाएँ।',
      newLabel: 'नया पासवर्ड (कम से कम 10 अक्षर)',
      confirmLabel: 'नया पासवर्ड दोबारा लिखें',
      show: 'पासवर्ड दिखाएँ',
      hide: 'पासवर्ड छुपाएँ',
      submit: 'नया पासवर्ड सहेजें',
      submitting: 'सहेजा जा रहा है...',
      doneTitle: 'पासवर्ड बदल गया!',
      doneBody: 'अब आप अपने नए पासवर्ड से साइन इन कर सकते हैं।',
      goLogin: 'लॉगिन पर जाएँ',
      requestNew: 'नया लिंक मँगवाएँ',
      tooShort: 'पासवर्ड कम से कम 10 अक्षरों का होना चाहिए।',
      mismatch: 'दोनों पासवर्ड मेल नहीं खाते।',
      expired: 'यह रीसेट लिंक समाप्त हो चुका है या पहले ही उपयोग हो चुका है।',
      generic: 'पासवर्ड रीसेट नहीं हो सका। कृपया फिर प्रयास करें।',
    },
  }[lang];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 10) {
      setError(c.tooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(c.mismatch);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        if (data.error === 'password_too_short') setError(c.tooShort);
        else if (data.error === 'password_mismatch') setError(c.mismatch);
        else if (data.error === 'token_expired' || data.error === 'token_invalid') setError(c.expired);
        else setError(c.generic);
        return;
      }
      setDone(true);
    } catch {
      setError(c.generic);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen px-4 py-8 sm:py-16">
      <div className="mx-auto max-w-sm">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <GymLogo gymName={gymName} logoUrl={settings.logo_url} size="md" />
            <span>{gymName}</span>
          </Link>
          <LanguageToggle />
        </div>

        <div className="gym-card p-6 sm:p-7">
          {!tokenValid ? (
            <div className="space-y-4 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
              <h1 className="text-lg font-bold text-slate-900">{c.invalidTitle}</h1>
              <p className="text-sm text-slate-600">{c.invalidBody}</p>
              <Link href="/admin/forgot" className="gym-btn-primary inline-flex px-4 py-2 text-sm">
                {c.requestNew}
              </Link>
            </div>
          ) : done ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h1 className="text-lg font-bold text-emerald-950">{c.doneTitle}</h1>
              <p className="text-sm text-slate-600">{c.doneBody}</p>
              <Link href="/admin/login" className="gym-btn-primary inline-flex px-5 py-2.5 text-sm">
                {c.goLogin}
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-bold text-slate-900">{c.title}</h1>
              <p className="mt-1 text-sm text-slate-600">{c.subtitle}</p>
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                    {error}
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700">{c.newLabel}</label>
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={10}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="gym-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">{c.confirmLabel}</label>
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={10}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="gym-input mt-1"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {showPw ? c.hide : c.show}
                </button>
                <button type="submit" disabled={submitting} className="gym-btn-primary w-full py-2.5 text-sm">
                  {submitting ? c.submitting : c.submit}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

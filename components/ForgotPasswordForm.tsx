'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { GymLogo } from './GymLogo';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function ForgotPasswordForm() {
  const { lang, gymName, settings } = useLanguage();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const c = {
    en: {
      title: 'Forgot Password',
      subtitle: 'Enter your admin email address and we will send you a password reset link.',
      email: 'Email',
      submit: 'Send Reset Link',
      submitting: 'Sending...',
      done: 'If this email belongs to an admin, a reset link has been sent.',
      rateLimited: 'Too many requests. Please wait and try again later.',
      generic: 'Something went wrong. Please try again.',
      back: 'Back to login',
    },
    hi: {
      title: 'पासवर्ड भूल गए?',
      subtitle: 'अपना एडमिन ईमेल डालें, हम आपको पासवर्ड रीसेट लिंक भेजेंगे।',
      email: 'ईमेल',
      submit: 'रीसेट लिंक भेजें',
      submitting: 'भेजा जा रहा है...',
      done: 'यदि यह ईमेल किसी एडमिन खाते से जुड़ा है, तो रीसेट लिंक भेज दिया गया है।',
      rateLimited: 'बहुत अधिक अनुरोध भेजे गए हैं। कृपया थोड़ी देर बाद प्रयास करें।',
      generic: 'कुछ गलत हो गया। कृपया फिर से प्रयास करें।',
      back: 'लॉगिन पर वापस जाएँ',
    },
  }[lang];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.status === 429) {
        setError(c.rateLimited);
        return;
      }
      if (!res.ok) {
        setError(c.generic);
        return;
      }
      setSent(true);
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
          <h1 className="text-xl font-bold text-slate-900">{c.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{c.subtitle}</p>

          {sent ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-2 text-sm font-medium text-emerald-900">{c.done}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="f-email" className="block text-sm font-medium text-slate-700">
                  {c.email}
                </label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="f-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="gym-input pl-9"
                  />
                </div>
              </div>
              <button type="submit" disabled={submitting} className="gym-btn-primary w-full py-2.5 text-sm">
                {submitting ? c.submitting : c.submit}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          <Link href="/admin/login" className="inline-flex items-center gap-1 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" />
            {c.back}
          </Link>
        </p>
      </div>
    </div>
  );
}

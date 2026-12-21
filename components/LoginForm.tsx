'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, Mail } from 'lucide-react';
import { formatTemplate } from '@/lib/i18n/messages';
import { GymLogo } from './GymLogo';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function LoginForm({ forgotPasswordEnabled = false }: { forgotPasswordEnabled?: boolean }) {
  const { lang, t, gymName, settings } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.status === 429) {
        setError(t.login.rateLimited);
        return;
      }
      if (res.status === 401) {
        setError(t.login.invalid);
        return;
      }
      if (!res.ok) {
        setError(t.common.errorGeneric);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { must_change_password?: boolean };
      router.push(data.must_change_password ? '/admin/account' : '/admin');
      router.refresh();
    } catch {
      setError(t.common.errorGeneric);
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
          <h1 className="text-xl font-bold text-slate-900">{t.login.title}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {formatTemplate(t.login.subtitle, { gym: gymName })}
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                {t.login.email}
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="gym-input pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                {t.login.password}
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="gym-input pl-9"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="gym-btn-primary w-full py-2.5 text-sm disabled:opacity-60"
            >
              {submitting ? t.login.submitting : t.login.submit}
            </button>

            {forgotPasswordEnabled && (
              <div className="text-center">
                <Link
                  href="/admin/forgot"
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  {lang === 'hi' ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
                </Link>
              </div>
            )}
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-slate-700 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.login.backHome}
          </Link>
        </p>
      </div>
    </div>
  );
}

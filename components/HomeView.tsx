'use client';

import Link from 'next/link';
import { formatTemplate } from '@/lib/i18n/messages';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function HomeView() {
  const { t, gymName } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/70 via-slate-50 to-slate-50">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-base text-white">
            {gymName.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <div className="leading-tight">{gymName}</div>
            <div className="text-xs font-normal text-slate-500">{t.appTagline}</div>
          </div>
        </div>
        <LanguageToggle />
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-10 sm:pt-16">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {formatTemplate(t.home.title, { gym: gymName })}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
            {t.home.subtitle}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <Link
            href="/inquiry"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-xl text-emerald-700">
              📝
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-emerald-700">
              {t.home.inquiryCardTitle}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{t.home.inquiryCardDesc}</p>
            <span className="mt-5 inline-flex items-center text-sm font-semibold text-emerald-700">
              {t.home.inquiryCta} →
            </span>
          </Link>

          <Link
            href="/admin"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-slate-400 hover:shadow-md"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-xl text-slate-700">
              🔐
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-slate-700">
              {t.home.adminCardTitle}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{t.home.adminCardDesc}</p>
            <span className="mt-5 inline-flex items-center text-sm font-semibold text-slate-800">
              {t.home.adminCta} →
            </span>
          </Link>
        </div>
      </main>
    </div>
  );
}

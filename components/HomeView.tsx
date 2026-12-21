'use client';

import Link from 'next/link';
import { ArrowRight, ClipboardList, ShieldCheck } from 'lucide-react';
import { formatTemplate } from '@/lib/i18n/messages';
import { GymLogo } from './GymLogo';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function HomeView() {
  const { t, gymName, settings } = useLanguage();

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2.5 font-bold text-slate-900">
          <GymLogo gymName={gymName} logoUrl={settings.logo_url} size="md" />
          <div>
            <div className="text-base leading-tight">{gymName}</div>
            <div className="text-xs font-medium text-slate-500">{t.appTagline}</div>
          </div>
        </div>
        <LanguageToggle />
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-10 sm:pt-16">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            {formatTemplate(t.home.title, { gym: gymName })}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {t.home.subtitle}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <Link
            href="/inquiry"
            className="gym-card group p-6 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
          >
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <ClipboardList className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-emerald-700">
              {t.home.inquiryCardTitle}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {t.home.inquiryCardDesc}
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              {t.home.inquiryCta}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </span>
          </Link>

          <Link
            href="/admin"
            className="gym-card group p-6 transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg"
          >
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-blue-700">
              {t.home.adminCardTitle}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {t.home.adminCardDesc}
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
              {t.home.adminCta}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>
      </main>
    </div>
  );
}

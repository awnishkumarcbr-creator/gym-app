'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { formatTemplate } from '@/lib/i18n/messages';
import { GymLogo } from './GymLogo';
import { InquiryForm } from './InquiryForm';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function InquiryPageView({ otpEnabled }: { otpEnabled: boolean }) {
  const { t, gymName, settings } = useLanguage();

  return (
    <div className="min-h-screen px-4 py-5 sm:py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-slate-900">
            <GymLogo gymName={gymName} logoUrl={settings.logo_url} size="md" />
            <span className="text-sm sm:text-base">{gymName}</span>
          </Link>
          <LanguageToggle />
        </div>

        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-600 p-6 text-white shadow-lg">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            {t.appTagline}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {formatTemplate(t.inquiry.title, { gym: gymName })}
          </h1>
          <p className="mt-1.5 text-sm text-emerald-50">{t.inquiry.subtitle}</p>
        </div>

        <div className="gym-card -mt-3 p-5 sm:p-7">
          <InquiryForm mode="public" otpEnabled={otpEnabled} />
        </div>
      </div>
    </div>
  );
}

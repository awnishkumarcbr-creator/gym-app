'use client';

import Link from 'next/link';
import { formatTemplate } from '@/lib/i18n/messages';
import { InquiryForm } from './InquiryForm';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function InquiryPageView() {
  const { t, gymName } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/70 via-slate-50 to-slate-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm text-white">
              {gymName.slice(0, 1).toUpperCase()}
            </span>
            <span>{gymName}</span>
          </Link>
          <LanguageToggle />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {formatTemplate(t.inquiry.title, { gym: gymName })}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.inquiry.subtitle}</p>
          </div>

          <InquiryForm mode="public" />
        </div>
      </div>
    </div>
  );
}

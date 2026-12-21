'use client';

import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { DEFAULT_TERMS_EN, DEFAULT_TERMS_HI, parseTermsBlocks } from '@/lib/terms';
import { GymLogo } from './GymLogo';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function TermsView({
  termsEn,
  termsHi,
  termsVersion,
}: {
  termsEn: string | null;
  termsHi: string | null;
  termsVersion: number;
}) {
  const { lang, gymName, settings } = useLanguage();
  const rawText =
    lang === 'hi'
      ? termsHi?.trim() || DEFAULT_TERMS_HI
      : termsEn?.trim() || DEFAULT_TERMS_EN;
  const blocks = parseTermsBlocks(rawText);

  return (
    <div className="min-h-screen px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link href="/inquiry" className="flex items-center gap-2.5 font-bold text-slate-900">
            <GymLogo gymName={gymName} logoUrl={settings.logo_url} size="sm" />
            <span>{gymName}</span>
          </Link>
          <LanguageToggle />
        </div>

        <article className="gym-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                  {lang === 'hi' ? 'नियम, शर्तें और गोपनीयता' : 'Terms & Privacy Policy'}
                </h1>
                <p className="text-xs font-medium text-slate-500">
                  {gymName} • v{termsVersion}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-700">
            {blocks.map((block, idx) =>
              block.type === 'paragraph' ? (
                <p key={idx} className="whitespace-pre-line">
                  {block.text}
                </p>
              ) : (
                <ul key={idx} className="list-disc space-y-1.5 pl-5 text-slate-700">
                  {block.items.map((item, itemIdx) => (
                    <li key={itemIdx}>{item}</li>
                  ))}
                </ul>
              ),
            )}
          </div>

          <div className="mt-8 border-t border-slate-100 pt-4">
            <Link
              href="/inquiry"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              {lang === 'hi' ? 'पूछताछ फॉर्म पर वापस जाएँ' : 'Back to Inquiry Form'}
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}

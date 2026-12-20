'use client';

import { useLanguage } from './LanguageProvider';

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={`inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 text-xs font-medium shadow-xs ${className}`}
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded-full px-2.5 py-1 transition ${
          lang === 'en'
            ? 'bg-emerald-600 text-white'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
        aria-pressed={lang === 'en'}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        className={`rounded-full px-2.5 py-1 transition ${
          lang === 'hi'
            ? 'bg-emerald-600 text-white'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
        aria-pressed={lang === 'hi'}
      >
        हिन्दी
      </button>
    </div>
  );
}

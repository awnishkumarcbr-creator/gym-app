'use client';

import { Globe } from 'lucide-react';
import { useLanguage } from './LanguageProvider';

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-xs ${className}`}
      role="group"
      aria-label="Language"
    >
      <Globe className="ml-2 mr-0.5 h-3.5 w-3.5 text-slate-400" />
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`min-h-[28px] rounded-full px-2.5 py-1 transition ${
          lang === 'en'
            ? 'bg-emerald-600 text-white shadow-xs'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
        aria-pressed={lang === 'en'}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        className={`min-h-[28px] rounded-full px-2.5 py-1 transition ${
          lang === 'hi'
            ? 'bg-emerald-600 text-white shadow-xs'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
        aria-pressed={lang === 'hi'}
      >
        हिन्दी
      </button>
    </div>
  );
}

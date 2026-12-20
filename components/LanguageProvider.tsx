'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getMessages, type Messages } from '@/lib/i18n/messages';
import type { Lang } from '@/lib/types';

type LanguageContextValue = {
  lang: Lang;
  t: Messages;
  setLang: (next: Lang) => Promise<void>;
  gymName: string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLang,
  gymName,
  children,
}: {
  initialLang: Lang;
  gymName: string;
  children: ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const router = useRouter();

  const setLang = useCallback(
    async (next: Lang) => {
      if (next === lang) return;
      setLangState(next);
      try {
        await fetch('/api/lang', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lang: next }),
        });
        router.refresh();
      } catch {
        // Keep optimistic client state if cookie update fails transiently.
      }
    },
    [lang, router],
  );

  return (
    <LanguageContext.Provider value={{ lang, t: getMessages(lang), setLang, gymName }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}

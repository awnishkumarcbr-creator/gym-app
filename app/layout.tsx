import type { Metadata } from 'next';
import { Noto_Sans, Noto_Sans_Devanagari } from 'next/font/google';
import type { ReactNode } from 'react';
import { LanguageProvider } from '@/components/LanguageProvider';
import { getGymName } from '@/lib/env';
import { getServerLang } from '@/lib/i18n/server';
import './globals.css';

const notoSans = Noto_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-devanagari',
});

export function generateMetadata(): Metadata {
  const gymName = getGymName();
  return {
    title: `${gymName} — Gym Management`,
    description: 'Bilingual (Hindi & English) gym management web app for small gyms in India.',
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await getServerLang();
  const gymName = getGymName();

  return (
    <html lang={lang} className={`${notoSans.variable} ${notoDevanagari.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <LanguageProvider initialLang={lang} gymName={gymName}>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

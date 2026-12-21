import type { Metadata } from 'next';
import { Noto_Sans, Noto_Sans_Devanagari } from 'next/font/google';
import type { ReactNode } from 'react';
import { LanguageProvider } from '@/components/LanguageProvider';
import { getServerLang } from '@/lib/i18n/server';
import {
  getGymSettings,
  resolveGymName,
  resolveLogoSrc,
  toClientSettings,
} from '@/lib/settings';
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

export async function generateMetadata(): Promise<Metadata> {
  const [settings, lang] = await Promise.all([getGymSettings(), getServerLang()]);
  const gymName = resolveGymName(settings, lang);
  const logoSrc = resolveLogoSrc(settings);

  return {
    title: `${gymName} — Gym Management`,
    description: 'Bilingual (Hindi & English) gym management web app for small gyms in India.',
    ...(logoSrc ? { icons: { icon: logoSrc, apple: logoSrc } } : {}),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [lang, settings] = await Promise.all([getServerLang(), getGymSettings()]);

  return (
    <html lang={lang} className={`${notoSans.variable} ${notoDevanagari.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <LanguageProvider initialLang={lang} settings={toClientSettings(settings)}>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

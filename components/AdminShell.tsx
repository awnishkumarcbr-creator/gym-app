'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  CreditCard,
  ExternalLink,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Receipt,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AdminRole } from '@/lib/types';
import { GymLogo } from './GymLogo';
import { useLanguage } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';
import { ToastProvider } from './ToastProvider';

export function AdminShell({
  adminEmail,
  adminRole = 'admin',
  mustChangePassword = false,
  children,
}: {
  adminEmail: string;
  adminRole?: AdminRole;
  mustChangePassword?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, t, gymName, settings } = useLanguage();
  const [loggingOut, setLoggingOut] = useState(false);

  // Force redirect to /admin/account when must_change_password is true.
  useEffect(() => {
    if (mustChangePassword && pathname !== '/admin/account') {
      router.replace('/admin/account');
    }
  }, [mustChangePassword, pathname, router]);

  const navItems = [
    { href: '/admin', label: t.nav.dashboard, icon: LayoutDashboard, exact: true },
    { href: '/admin/inquiries', label: t.nav.inquiries, icon: UserPlus },
    { href: '/admin/members', label: t.nav.members, icon: Users },
    { href: '/admin/dues', label: t.nav.dues, icon: IndianRupee },
    { href: '/admin/collections', label: t.nav.collections, icon: Receipt },
    { href: '/admin/whatsapp', label: t.nav.whatsapp, icon: MessageCircle },
    { href: '/admin/plans', label: t.nav.plans, icon: CreditCard },
    { href: '/admin/settings', label: t.nav.settings, icon: Settings },
    ...(adminRole === 'super_admin'
      ? [{ href: '/admin/users', label: lang === 'hi' ? 'एडमिन' : 'Admins', icon: ShieldCheck }]
      : []),
  ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  }

  const blockedByPasswordChange = mustChangePassword && pathname !== '/admin/account';

  return (
    <ToastProvider>
      <div className="min-h-screen">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/admin" className="flex items-center gap-2.5 font-bold text-slate-900">
              <GymLogo gymName={gymName} logoUrl={settings.logo_url} size="md" />
              <div className="hidden sm:block">
                <div className="text-sm font-bold leading-tight">{gymName}</div>
                <div className="text-[11px] font-medium text-slate-500">{t.appTagline}</div>
              </div>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/inquiry"
                className="gym-btn-secondary hidden min-h-[34px] px-3 py-1.5 text-xs md:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t.nav.publicForm}
              </Link>
              <Link
                href="/admin/account"
                title={adminEmail}
                className="gym-btn-secondary min-h-[36px] px-2.5 py-1.5 text-xs"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {lang === 'hi' ? 'पासवर्ड' : 'Password'}
                </span>
              </Link>
              <LanguageToggle />
              <span className="hidden max-w-[140px] truncate text-xs font-medium text-slate-500 xl:inline">
                {adminEmail}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="gym-btn-secondary min-h-[36px] px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.nav.logout}</span>
              </button>
            </div>
          </div>

          {!mustChangePassword && (
            <nav className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 pb-2.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 pb-12">
          {blockedByPasswordChange ? (
            <div className="gym-card mx-auto max-w-md p-6 text-center text-sm text-slate-700">
              {lang === 'hi'
                ? 'आगे बढ़ने से पहले अपना पासवर्ड बदलें...'
                : 'Redirecting to change your temporary password...'}
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </ToastProvider>
  );
}

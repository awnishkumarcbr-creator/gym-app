'use client';

import { BadgeCheck } from 'lucide-react';
import type { PersonStatus } from '@/lib/types';
import { useLanguage } from './LanguageProvider';

const STATUS_CLASSES: Record<PersonStatus, string> = {
  inquiry: 'bg-blue-100 text-blue-800 border-blue-200',
  trial: 'bg-purple-100 text-purple-800 border-purple-200',
  member: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  expired: 'bg-rose-100 text-rose-800 border-rose-200',
  inactive: 'bg-slate-200 text-slate-700 border-slate-300',
};

export function StatusBadge({ status }: { status: PersonStatus }) {
  const { t } = useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      {t.statuses[status]}
    </span>
  );
}

export function AccentBadge({
  tone,
  children,
}: {
  tone: 'blue' | 'purple' | 'green' | 'amber' | 'orange' | 'red' | 'gray';
  children: React.ReactNode;
}) {
  const classes: Record<typeof tone, string> = {
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    purple: 'bg-purple-100 text-purple-800 border-purple-200',
    green: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    orange: 'bg-orange-100 text-orange-800 border-orange-200',
    red: 'bg-rose-100 text-rose-800 border-rose-200',
    gray: 'bg-slate-200 text-slate-700 border-slate-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes[tone]}`}
    >
      {children}
    </span>
  );
}

export function VerifiedBadge() {
  const { t } = useLanguage();
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
      <BadgeCheck className="h-3 w-3" />
      {t.common.verified}
    </span>
  );
}

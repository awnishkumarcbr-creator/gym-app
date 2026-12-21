'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  IndianRupee,
  Info,
} from 'lucide-react';
import { formatINR } from '@/lib/date';
import { formatTemplate } from '@/lib/i18n/messages';
import type { WhatsAppMode } from '@/lib/types';
import {
  manualLogKey,
  type DailyWhatsAppLists,
  type WhatsAppListItem,
} from '@/lib/whatsapp/manual';
import { useLanguage } from './LanguageProvider';
import { AccentBadge } from './StatusBadge';
import { WhatsAppButton } from './WhatsAppButton';

export function WhatsAppListView({
  lists,
  whatsappMode,
}: {
  lists: DailyWhatsAppLists;
  whatsappMode: WhatsAppMode;
}) {
  const { t } = useLanguage();
  const [openedLocal, setOpenedLocal] = useState<Set<string>>(() => new Set());

  function markOpened(item: WhatsAppListItem) {
    const key = manualLogKey(item.person_id, item.membership_id, item.kind);
    setOpenedLocal((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }

  function isOpened(item: WhatsAppListItem): boolean {
    return item.opened_today || openedLocal.has(manualLogKey(item.person_id, item.membership_id, item.kind));
  }

  const sections = [
    {
      id: 'expiring',
      title: t.whatsappPage.sectionExpiring,
      items: lists.expiring,
      icon: CalendarClock,
      headerBg: 'bg-amber-50/80 border-amber-100',
      iconBg: 'bg-amber-100 text-amber-700',
      titleColor: 'text-amber-950',
    },
    {
      id: 'overdue',
      title: t.whatsappPage.sectionOverdue,
      items: lists.overdue,
      icon: AlertTriangle,
      headerBg: 'bg-rose-50/80 border-rose-100',
      iconBg: 'bg-rose-100 text-rose-700',
      titleColor: 'text-rose-950',
    },
    {
      id: 'dues',
      title: t.whatsappPage.sectionDues,
      items: lists.dues,
      icon: IndianRupee,
      headerBg: 'bg-orange-50/80 border-orange-100',
      iconBg: 'bg-orange-100 text-orange-700',
      titleColor: 'text-orange-950',
    },
    {
      id: 'trials',
      title: t.whatsappPage.sectionTrials,
      items: lists.trials,
      icon: Clock,
      headerBg: 'bg-purple-50/80 border-purple-100',
      iconBg: 'bg-purple-100 text-purple-700',
      titleColor: 'text-purple-950',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.whatsappPage.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{t.whatsappPage.subtitle}</p>
        </div>
        <AccentBadge tone={whatsappMode === 'api' ? 'green' : 'blue'}>
          {whatsappMode === 'api'
            ? t.whatsappPage.modeBadgeApi
            : t.whatsappPage.modeBadgeManual}
        </AccentBadge>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-xs leading-relaxed text-blue-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <p>{t.whatsappPage.notice}</p>
      </div>

      {sections.map((section) => {
        const Icon = section.icon;
        return (
          <section key={section.id} id={section.id} className="gym-card scroll-mt-32 overflow-hidden">
            <div className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${section.headerBg}`}>
              <div className="flex items-center gap-3">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${section.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className={`text-base font-bold ${section.titleColor}`}>
                  {section.title} ({section.items.length})
                </h2>
              </div>
            </div>

            {section.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-5 py-8 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                <p className="text-sm font-medium text-slate-500">{t.whatsappPage.emptySection}</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 bg-white">
                {section.items.map((item) => {
                  const opened = isOpened(item);
                  return (
                    <div
                      key={`${section.id}-${item.person_id}-${item.membership_id ?? 'null'}-${item.kind}`}
                      className="flex flex-col gap-3 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/members/${item.person_id}`}
                            className="font-bold text-slate-900 hover:text-emerald-700 hover:underline"
                          >
                            {item.name}
                          </Link>
                          <span className="text-xs font-medium text-slate-500">{item.mobile}</span>
                          <AccentBadge tone="gray">
                            {item.language === 'hi' ? 'हिन्दी' : 'EN'}
                          </AccentBadge>

                          {section.id === 'expiring' && item.days_left !== undefined && (
                            <AccentBadge tone="amber">
                              {item.days_left === 0
                                ? t.common.endsToday
                                : formatTemplate(t.common.daysLeft, { n: item.days_left })}
                            </AccentBadge>
                          )}
                          {section.id === 'overdue' && item.overdue_days !== undefined && (
                            <AccentBadge tone="red">
                              {formatTemplate(t.common.overdueDays, { n: item.overdue_days })}
                            </AccentBadge>
                          )}
                          {section.id === 'dues' && item.due !== undefined && (
                            <AccentBadge tone="orange">
                              {t.whatsappPage.dueLabel}: {formatINR(item.due)}
                            </AccentBadge>
                          )}
                          {section.id === 'trials' && item.days_left !== undefined && (
                            <AccentBadge tone="purple">
                              {item.days_left < 0
                                ? formatTemplate(t.common.trialEnded, { n: Math.abs(item.days_left) })
                                : t.common.trialEndsToday}
                            </AccentBadge>
                          )}
                          {opened && (
                            <AccentBadge tone="green">
                              <Check className="h-3 w-3" />
                              {t.whatsappPage.openedToday}
                            </AccentBadge>
                          )}
                        </div>

                        <p className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
                          {item.message}
                        </p>
                      </div>

                      <div className="shrink-0 sm:pl-3">
                        <WhatsAppButton
                          href={item.link}
                          personId={item.person_id}
                          membershipId={item.membership_id}
                          kind={item.kind}
                          label={t.whatsappPage.sendOnWhatsApp}
                          onOpened={() => markOpened(item)}
                          className="w-full sm:w-auto"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

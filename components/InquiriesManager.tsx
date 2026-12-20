'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { formatDate, formatDateTimeIST } from '@/lib/date';
import { formatTemplate } from '@/lib/i18n/messages';
import { filterPeople, trialDaysLeft } from '@/lib/members';
import type { Person, Plan } from '@/lib/types';
import { InquiryForm } from './InquiryForm';
import { useLanguage } from './LanguageProvider';
import { MakeMemberDialog } from './MakeMemberDialog';

export function InquiriesManager({
  initialPeople,
  plans,
  today,
}: {
  initialPeople: Person[];
  plans: Plan[];
  today: string;
}) {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [trialLoadingId, setTrialLoadingId] = useState<string | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visiblePeople = useMemo(
    () => filterPeople(initialPeople, query),
    [initialPeople, query],
  );

  async function handleStartTrial(person: Person) {
    setTrialLoadingId(person.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/people/${person.id}/trial`, {
        method: 'POST',
      });
      if (!res.ok) {
        setError(t.common.errorGeneric);
        return;
      }
      setNotice(`${person.name}: ${t.inquiriesPage.trialStarted}`);
      router.refresh();
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setTrialLoadingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.inquiriesPage.title}</h1>
          <p className="text-sm text-slate-600">{t.inquiriesPage.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          {showAddForm ? t.common.close : `+ ${t.inquiriesPage.addInquiry}`}
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {showAddForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            {t.inquiriesPage.addInquiryTitle}
          </h2>
          <InquiryForm
            mode="admin"
            onAdminCreated={() => {
              setNotice(t.inquiriesPage.inquiryCreated);
              setShowAddForm(false);
              router.refresh();
            }}
          />
        </div>
      )}

      <div className="flex items-center gap-3">
        <input
          type="search"
          placeholder={t.inquiriesPage.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      {visiblePeople.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {t.inquiriesPage.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">{t.inquiriesPage.colCode}</th>
                <th className="px-4 py-3 font-semibold">{t.inquiriesPage.colName}</th>
                <th className="px-4 py-3 font-semibold">{t.inquiriesPage.colMobile}</th>
                <th className="px-4 py-3 font-semibold">{t.inquiriesPage.colStatus}</th>
                <th className="px-4 py-3 font-semibold">{t.inquiriesPage.colTrial}</th>
                <th className="px-4 py-3 font-semibold">{t.inquiriesPage.colCreated}</th>
                <th className="px-4 py-3 text-right font-semibold">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visiblePeople.map((person) => {
                const days = trialDaysLeft(person, today);
                return (
                  <tr key={person.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {person.member_code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{person.name}</div>
                      <div className="text-xs text-slate-500">
                        {person.language === 'hi' ? 'हिन्दी' : 'English'}
                        {person.aadhaar_last4
                          ? ` • ${t.inquiriesPage.aadhaarShort}: XXXX-${person.aadhaar_last4}`
                          : ''}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">{person.mobile}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          person.status === 'trial'
                            ? 'bg-violet-100 text-violet-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {t.statuses[person.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                      {person.trial_start && person.trial_end ? (
                        <div>
                          <div>
                            {formatDate(person.trial_start, lang)} –{' '}
                            {formatDate(person.trial_end, lang)}
                          </div>
                          {days !== null && (
                            <div
                              className={`mt-0.5 font-medium ${
                                days < 0
                                  ? 'text-rose-600'
                                  : days === 0
                                    ? 'text-amber-600'
                                    : 'text-violet-700'
                              }`}
                            >
                              {days < 0
                                ? formatTemplate(t.common.trialEnded, { n: Math.abs(days) })
                                : days === 0
                                  ? t.common.trialEndsToday
                                  : formatTemplate(t.common.daysLeft, { n: days })}
                            </div>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {formatDateTimeIST(person.created_at, lang)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        {person.status === 'inquiry' && (
                          <button
                            type="button"
                            onClick={() => handleStartTrial(person)}
                            disabled={trialLoadingId === person.id}
                            className="rounded-lg border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-800 hover:bg-violet-100 disabled:opacity-60"
                          >
                            {trialLoadingId === person.id
                              ? t.inquiriesPage.startingTrial
                              : t.inquiriesPage.startTrial}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedPerson(person)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          {t.inquiriesPage.makeMember}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedPerson && (
        <MakeMemberDialog
          open={true}
          onClose={() => setSelectedPerson(null)}
          onSuccess={() => {
            setNotice(`${selectedPerson.name}: ${t.makeMemberDialog.success}`);
            router.refresh();
          }}
          personId={selectedPerson.id}
          personName={selectedPerson.name}
          plans={plans}
          defaultStartDate={today}
        />
      )}
    </div>
  );
}

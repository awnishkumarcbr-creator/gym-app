'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { formatDate, formatDateTimeIST } from '@/lib/date';
import { formatTemplate } from '@/lib/i18n/messages';
import { filterPeople, trialDaysLeft } from '@/lib/members';
import type { Person, Plan } from '@/lib/types';
import { buildManualMessageText, buildWhatsAppLink } from '@/lib/whatsapp/manual';
import { EditPersonDialog } from './EditPersonDialog';
import { InquiryForm, type DuplicateInactiveInfo } from './InquiryForm';
import { useLanguage } from './LanguageProvider';
import { MakeMemberDialog } from './MakeMemberDialog';
import { StatusBadge, VerifiedBadge } from './StatusBadge';
import { useToast } from './ToastProvider';
import { WhatsAppButton } from './WhatsAppButton';

export function InquiriesManager({
  initialPeople,
  plans,
  today,
}: {
  initialPeople: Person[];
  plans: Plan[];
  today: string;
}) {
  const { lang, t, gymName } = useLanguage();
  const router = useRouter();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [trialLoadingId, setTrialLoadingId] = useState<string | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<{ id: string; name: string; renew?: boolean } | null>(null);
  const [editTarget, setEditTarget] = useState<Person | null>(null);
  const [inactiveDup, setInactiveDup] = useState<DuplicateInactiveInfo | null>(null);
  const [reactivating, setReactivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visiblePeople = useMemo(
    () => filterPeople(initialPeople, query),
    [initialPeople, query],
  );

  async function handleStartTrial(person: Person) {
    setTrialLoadingId(person.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/people/${person.id}/trial`, {
        method: 'POST',
      });
      if (!res.ok) {
        setError(t.common.errorGeneric);
        return;
      }
      showToast(`${person.name}: ${t.inquiriesPage.trialStarted}`);
      router.refresh();
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setTrialLoadingId(null);
    }
  }

  async function handleReactivateDuplicate(info: DuplicateInactiveInfo) {
    setReactivating(true);
    try {
      const res = await fetch(`/api/admin/people/${info.person_id}/reactivate`, {
        method: 'POST',
      });
      if (!res.ok) {
        showToast(t.common.errorGeneric, 'error');
        return;
      }
      showToast(formatTemplate(t.deactivateDialog.reactivateSuccess, { name: info.name }));
      setInactiveDup(null);
      setShowAddForm(false);
      router.refresh();
    } finally {
      setReactivating(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.inquiriesPage.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{t.inquiriesPage.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setInactiveDup(null);
          }}
          className={showAddForm ? 'gym-btn-secondary px-4 py-2.5 text-sm' : 'gym-btn-primary px-4 py-2.5 text-sm'}
        >
          {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAddForm ? t.common.close : t.inquiriesPage.addInquiry}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {inactiveDup && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p className="text-sm font-medium text-amber-950">
                {formatTemplate(t.inquiriesPage.duplicateInactiveAdmin, { name: inactiveDup.name })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={reactivating}
                onClick={() => handleReactivateDuplicate(inactiveDup)}
                className="gym-btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
              >
                <UserCheck className="h-3.5 w-3.5" />
                {t.membersPage.reactivate}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedPerson({
                    id: inactiveDup.person_id,
                    name: inactiveDup.name,
                    renew: true,
                  })
                }
                className="gym-btn-primary min-h-[36px] px-3 py-1.5 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.membersPage.renew}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddForm && (
        <div className="gym-card p-5 sm:p-6">
          <h2 className="mb-4 text-base font-bold text-slate-900">
            {t.inquiriesPage.addInquiryTitle}
          </h2>
          <InquiryForm
            mode="admin"
            onAdminCreated={() => {
              showToast(t.inquiriesPage.inquiryCreated);
              setShowAddForm(false);
              setInactiveDup(null);
              router.refresh();
            }}
            onDuplicateInactive={(info) => setInactiveDup(info)}
          />
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          placeholder={t.inquiriesPage.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="gym-input pl-9"
        />
      </div>

      {visiblePeople.length === 0 ? (
        <div className="gym-card flex flex-col items-center justify-center gap-2 border-dashed p-10 text-center">
          <UserPlus className="h-9 w-9 text-slate-300" />
          <p className="text-sm font-medium text-slate-500">{t.inquiriesPage.empty}</p>
        </div>
      ) : (
        <div className="gym-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">{t.inquiriesPage.colCode}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.inquiriesPage.colName}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.inquiriesPage.colMobile}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.inquiriesPage.colStatus}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.inquiriesPage.colTrial}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.inquiriesPage.colCreated}</th>
                  <th className="px-4 py-3.5 text-right font-semibold">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {visiblePeople.map((person) => {
                  const days = trialDaysLeft(person, today);
                  const kind = person.status === 'trial' ? 'trial_followup' : 'welcome';
                  const waText = buildManualMessageText(kind, person.language, {
                    name: person.name,
                    gymName,
                  });
                  const waLink = buildWhatsAppLink(person.mobile, waText);

                  return (
                    <tr key={person.id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-500">
                        {person.member_code}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900">{person.name}</span>
                          {person.mobile_verified && <VerifiedBadge />}
                        </div>
                        <div className="text-xs text-slate-500">
                          {person.language === 'hi' ? 'हिन्दी' : 'English'}
                          {person.aadhaar_last4
                            ? ` • ${t.inquiriesPage.aadhaarShort}: XXXX-${person.aadhaar_last4}`
                            : ''}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">{person.mobile}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge status={person.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                        {person.trial_start && person.trial_end ? (
                          <div>
                            <div>
                              {formatDate(person.trial_start, lang)} –{' '}
                              {formatDate(person.trial_end, lang)}
                            </div>
                            {days !== null && (
                              <div
                                className={`mt-0.5 font-semibold ${
                                  days < 0
                                    ? 'text-rose-600'
                                    : days === 0
                                      ? 'text-amber-600'
                                      : 'text-purple-700'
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
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTimeIST(person.created_at, lang)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          <WhatsAppButton
                            href={waLink}
                            personId={person.id}
                            membershipId={null}
                            kind={kind}
                            compact
                          />
                          <button
                            type="button"
                            onClick={() => setEditTarget(person)}
                            title={t.common.edit}
                            aria-label={t.common.edit}
                            className="gym-btn-secondary min-h-[36px] px-2.5 py-1.5 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {person.status === 'inquiry' && (
                            <button
                              type="button"
                              onClick={() => handleStartTrial(person)}
                              disabled={trialLoadingId === person.id}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 disabled:opacity-60"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              {trialLoadingId === person.id
                                ? t.inquiriesPage.startingTrial
                                : t.inquiriesPage.startTrial}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedPerson({ id: person.id, name: person.name })}
                            className="gym-btn-primary min-h-[36px] px-3 py-1.5 text-xs"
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
        </div>
      )}

      {selectedPerson && (
        <MakeMemberDialog
          open={true}
          onClose={() => setSelectedPerson(null)}
          onSuccess={() => {
            showToast(`${selectedPerson.name}: ${t.makeMemberDialog.success}`);
            setInactiveDup(null);
            setShowAddForm(false);
            router.refresh();
          }}
          personId={selectedPerson.id}
          personName={selectedPerson.name}
          plans={plans}
          defaultStartDate={today}
          isRenewal={Boolean(selectedPerson.renew)}
        />
      )}

      <EditPersonDialog
        open={Boolean(editTarget)}
        person={editTarget}
        onClose={() => setEditTarget(null)}
        onReload={() => {
          setEditTarget(null);
          router.refresh();
        }}
        onSaved={(_updated, mobileChanged) => {
          showToast(
            mobileChanged
              ? lang === 'hi'
                ? 'विवरण सहेजा गया। नया मोबाइल नंबर असत्यापित है।'
                : 'Details saved. The new mobile number is not verified.'
              : t.common.saved,
          );
          router.refresh();
        }}
      />
    </div>
  );
}

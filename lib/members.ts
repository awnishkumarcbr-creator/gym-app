/**
 * Pure helpers for working with member summaries. Keeping these free of I/O makes the
 * dashboard, filters, CSV export and tests all share exactly the same rules.
 *
 * "Current membership" for a person = the membership with the furthest end_date
 * (ties broken by the newest membership id). This is what the Members list shows
 * after a renewal, while the detail page still shows every membership.
 */

import { diffDays, roundMoney } from './date';
import type { MemberFilter, MemberSummary, Person } from './types';

export type DashboardStats = {
  newInquiries: number;
  activeTrials: number;
  activeMembers: number;
  expiringSoon: number;
  totalDues: number;
};

/** One row per person: their current (latest ending) membership. Sorted by name. */
export function pickCurrentMemberships(rows: MemberSummary[]): MemberSummary[] {
  const best = new Map<string, MemberSummary>();
  for (const row of rows) {
    const current = best.get(row.person_id);
    if (
      !current ||
      row.end_date > current.end_date ||
      (row.end_date === current.end_date && row.membership_id > current.membership_id)
    ) {
      best.set(row.person_id, row);
    }
  }
  return Array.from(best.values()).sort(
    (a, b) =>
      a.person_name.localeCompare(b.person_name, 'en', { sensitivity: 'base' }) ||
      a.membership_id - b.membership_id,
  );
}

/** Recompute days_left against a given IST date (ignores any stale view value). */
export function withDaysLeft(rows: MemberSummary[], today: string): MemberSummary[] {
  return rows.map((row) => ({ ...row, days_left: diffDays(today, row.end_date) }));
}

export function filterMembers(rows: MemberSummary[], filter: MemberFilter): MemberSummary[] {
  switch (filter) {
    case 'expiring':
      return rows.filter((row) => row.days_left >= 0 && row.days_left <= 7);
    case 'dues':
      return rows.filter((row) => row.due > 0.004);
    case 'expired':
      return rows.filter((row) => row.days_left < 0);
    default:
      return rows;
  }
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

/** Search members by name, member code, plan or mobile (spaces/+91 are ignored for mobile). */
export function searchMembers(rows: MemberSummary[], query: string): MemberSummary[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  const qDigits = digitsOnly(q);
  return rows.filter((row) => {
    const haystack = `${row.person_name} ${row.member_code} ${row.plan_name}`.toLowerCase();
    if (haystack.includes(q)) return true;
    if (row.mobile.toLowerCase().includes(q)) return true;
    return qDigits.length >= 3 && digitsOnly(row.mobile).includes(qDigits);
  });
}

/** Search inquiries/trials by name, member code or mobile. */
export function filterPeople<T extends Pick<Person, 'name' | 'member_code' | 'mobile'>>(
  people: T[],
  query: string,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return people;
  const qDigits = digitsOnly(q);
  return people.filter((person) => {
    if (person.name.toLowerCase().includes(q)) return true;
    if (person.member_code.toLowerCase().includes(q)) return true;
    if (person.mobile.toLowerCase().includes(q)) return true;
    return qDigits.length >= 3 && digitsOnly(person.mobile).includes(qDigits);
  });
}

/**
 * Dashboard numbers.
 *  - active members: current membership has not ended (days_left >= 0)
 *  - expiring soon: current membership ends today or within the next 7 days
 *  - total dues: every unpaid rupee across ALL memberships (including old ones)
 */
export function computeDashboard(
  allSummaries: MemberSummary[],
  people: Pick<Person, 'status' | 'trial_end'>[],
  today: string,
): DashboardStats {
  const current = withDaysLeft(pickCurrentMemberships(allSummaries), today);
  return {
    newInquiries: people.filter((p) => p.status === 'inquiry').length,
    activeTrials: people.filter(
      (p) => p.status === 'trial' && p.trial_end !== null && p.trial_end >= today,
    ).length,
    activeMembers: current.filter((row) => row.days_left >= 0).length,
    expiringSoon: current.filter((row) => row.days_left >= 0 && row.days_left <= 7).length,
    totalDues: roundMoney(
      allSummaries.reduce((sum, row) => sum + Math.max(0, row.due), 0),
    ),
  };
}

/** Days left in a trial (null when the person has no trial dates). */
export function trialDaysLeft(
  person: Pick<Person, 'trial_end'>,
  today: string,
): number | null {
  if (!person.trial_end) return null;
  return diffDays(today, person.trial_end);
}

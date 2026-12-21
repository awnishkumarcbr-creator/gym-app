/**
 * Pure helpers for working with member summaries. Keeping these free of I/O makes the
 * dashboard, filters, dues, CSV export, WhatsApp list and tests share exact rules.
 *
 * "Current membership" for a person = the membership with the furthest end_date
 * (ties broken by the newest membership id).
 * Inactive people (`person_status === 'inactive'`) are excluded from every default view.
 */

import { diffDays, roundMoney } from './date';
import type { MemberFilter, MemberSummary, Person } from './types';

export type DashboardStats = {
  newInquiries: number;
  activeTrials: number;
  activeMembers: number;
  expiringSoon: number;
  overdueCount: number;
  inactiveCount: number;
  totalDues: number;
  activeDues: number;
  overdueDues: number;
  inactiveUnpaid: number;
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

/** Exclude soft-deleted (inactive) members from active lists and counts. */
export function excludeInactiveMembers(rows: MemberSummary[]): MemberSummary[] {
  return rows.filter((row) => row.person_status !== 'inactive');
}

/** Recompute days_left, is_overdue and overdue_days against a given IST date. */
export function withDaysLeft(rows: MemberSummary[], today: string): MemberSummary[] {
  return rows.map((row) => {
    const daysLeft = diffDays(today, row.end_date);
    const isOverdue = daysLeft < 0 && row.person_status !== 'inactive';
    const overdueDays = isOverdue ? Math.abs(daysLeft) : 0;
    return {
      ...row,
      days_left: daysLeft,
      is_overdue: isOverdue,
      overdue_days: overdueDays,
    };
  });
}

export function filterMembers(rows: MemberSummary[], filter: MemberFilter): MemberSummary[] {
  if (filter === 'inactive') {
    return rows.filter((row) => row.person_status === 'inactive');
  }

  const activeRows = excludeInactiveMembers(rows);
  switch (filter) {
    case 'expiring':
      return activeRows.filter((row) => row.days_left >= 0 && row.days_left <= 7);
    case 'overdue':
    case 'expired':
      return activeRows.filter((row) => row.days_left < 0);
    case 'overdue30':
      return activeRows.filter((row) => row.days_left <= -30);
    case 'dues':
      return activeRows.filter((row) => row.due > 0.004);
    default:
      return activeRows;
  }
}

/** Current overdue memberships (non-inactive), sorted most overdue first. */
export function pickOverdueMembers(rows: MemberSummary[]): MemberSummary[] {
  return excludeInactiveMembers(pickCurrentMemberships(rows))
    .filter((row) => row.is_overdue || row.days_left < 0)
    .sort((a, b) => b.overdue_days - a.overdue_days || a.person_name.localeCompare(b.person_name));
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

/** Search inquiries/trials/inactive people by name, member code or mobile. */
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
 * Dashboard numbers:
 *  - active members: current non-inactive membership with days_left >= 0
 *  - expiring soon: current non-inactive membership with 0 <= days_left <= 7
 *  - overdue: current non-inactive membership with days_left < 0
 *  - inactive count: all people with status === 'inactive'
 *  - total dues: sum of positive dues across ALL non-inactive memberships (active + expired/overdue)
 *  - inactiveUnpaid: separate sum for inactive members (NOT part of totalDues)
 */
export function computeDashboard(
  allSummaries: MemberSummary[],
  people: Pick<Person, 'status' | 'trial_end'>[],
  today: string,
): DashboardStats {
  const normalised = withDaysLeft(allSummaries, today);
  const activeSummaries = excludeInactiveMembers(normalised);
  const inactiveSummaries = normalised.filter((row) => row.person_status === 'inactive');
  const current = pickCurrentMemberships(activeSummaries);

  const activeDues = roundMoney(
    activeSummaries
      .filter((row) => row.days_left >= 0)
      .reduce((sum, row) => sum + Math.max(0, row.due), 0),
  );
  const overdueDues = roundMoney(
    activeSummaries
      .filter((row) => row.days_left < 0)
      .reduce((sum, row) => sum + Math.max(0, row.due), 0),
  );
  const inactiveUnpaid = roundMoney(
    inactiveSummaries.reduce((sum, row) => sum + Math.max(0, row.due), 0),
  );

  return {
    newInquiries: people.filter((p) => p.status === 'inquiry').length,
    activeTrials: people.filter(
      (p) => p.status === 'trial' && p.trial_end !== null && p.trial_end >= today,
    ).length,
    activeMembers: current.filter((row) => row.days_left >= 0).length,
    expiringSoon: current.filter((row) => row.days_left >= 0 && row.days_left <= 7).length,
    overdueCount: current.filter((row) => row.days_left < 0).length,
    inactiveCount: people.filter((p) => p.status === 'inactive').length,
    totalDues: roundMoney(activeDues + overdueDues),
    activeDues,
    overdueDues,
    inactiveUnpaid,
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

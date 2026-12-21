import 'server-only';

import { getDb } from './db';
import { todayIST } from './date';
import { withDaysLeft } from './members';
import type {
  CollectionPaymentRow,
  MemberSummary,
  Membership,
  MembershipExtension,
  MessageLog,
  Payment,
  Person,
  PersonChange,
  Plan,
} from './types';

function toNumber(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function mapPlan(row: Record<string, unknown>): Plan {
  return {
    id: toNumber(row.id),
    name: String(row.name),
    months: toNumber(row.months),
    fee: toNumber(row.fee),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

export function mapPerson(row: Record<string, unknown>): Person {
  return {
    id: String(row.id),
    member_code: String(row.member_code),
    name: String(row.name),
    mobile: String(row.mobile),
    dob: row.dob ? String(row.dob) : null,
    address: row.address ? String(row.address) : null,
    aadhaar_last4: row.aadhaar_last4 ? String(row.aadhaar_last4) : null,
    status: row.status as Person['status'],
    trial_start: row.trial_start ? String(row.trial_start) : null,
    trial_end: row.trial_end ? String(row.trial_end) : null,
    language: row.language as Person['language'],
    consent: Boolean(row.consent),
    mobile_verified: Boolean(row.mobile_verified),
    deactivated_at: row.deactivated_at ? String(row.deactivated_at) : null,
    deactivation_reason: row.deactivation_reason ? String(row.deactivation_reason) : null,
    internal_note: row.internal_note ? String(row.internal_note) : null,
    updated_at: row.updated_at ? String(row.updated_at) : null,
    created_at: String(row.created_at),
  };
}

export function mapPersonChange(row: Record<string, unknown>): PersonChange {
  return {
    id: toNumber(row.id),
    person_id: String(row.person_id),
    field: String(row.field),
    old_value: row.old_value === null || row.old_value === undefined ? null : String(row.old_value),
    new_value: row.new_value === null || row.new_value === undefined ? null : String(row.new_value),
    changed_by: String(row.changed_by),
    changed_at: String(row.changed_at),
  };
}

export function mapSummary(row: Record<string, unknown>): MemberSummary {
  return {
    membership_id: toNumber(row.membership_id),
    person_id: String(row.person_id),
    member_code: String(row.member_code),
    person_name: String(row.person_name),
    mobile: String(row.mobile),
    language: row.language as MemberSummary['language'],
    person_status: row.person_status as MemberSummary['person_status'],
    plan_id: toNumber(row.plan_id),
    plan_name: String(row.plan_name),
    start_date: String(row.start_date),
    end_date: String(row.end_date),
    total_fee: toNumber(row.total_fee),
    paid: toNumber(row.paid),
    due: toNumber(row.due),
    days_left: toNumber(row.days_left),
    is_overdue: Boolean(row.is_overdue),
    overdue_days: toNumber(row.overdue_days),
    deactivated_at: row.deactivated_at ? String(row.deactivated_at) : null,
    deactivation_reason: row.deactivation_reason ? String(row.deactivation_reason) : null,
    mobile_verified: Boolean(row.mobile_verified),
    created_at: String(row.created_at),
  };
}

export function mapMembership(row: Record<string, unknown>): Membership {
  return {
    id: toNumber(row.id),
    person_id: String(row.person_id),
    plan_id: toNumber(row.plan_id),
    start_date: String(row.start_date),
    end_date: String(row.end_date),
    total_fee: toNumber(row.total_fee),
    created_at: String(row.created_at),
  };
}

export function mapPayment(row: Record<string, unknown>): Payment {
  return {
    id: toNumber(row.id),
    membership_id: toNumber(row.membership_id),
    amount: toNumber(row.amount),
    paid_on: String(row.paid_on),
    mode: row.mode as Payment['mode'],
    note: row.note ? String(row.note) : null,
    is_voided: Boolean(row.is_voided),
    voided_at: row.voided_at ? String(row.voided_at) : null,
    void_reason: row.void_reason ? String(row.void_reason) : null,
    created_at: String(row.created_at),
  };
}

export function mapExtension(row: Record<string, unknown>): MembershipExtension {
  return {
    id: toNumber(row.id),
    membership_id: toNumber(row.membership_id),
    person_id: String(row.person_id),
    days: toNumber(row.days),
    old_end_date: String(row.old_end_date),
    new_end_date: String(row.new_end_date),
    reason: row.reason ? String(row.reason) : null,
    created_at: String(row.created_at),
  };
}

export function mapMessageLog(row: Record<string, unknown>): MessageLog {
  return {
    id: toNumber(row.id),
    person_id: String(row.person_id),
    membership_id: row.membership_id === null || row.membership_id === undefined ? null : toNumber(row.membership_id),
    kind: row.kind as MessageLog['kind'],
    sent_at: String(row.sent_at),
    status: row.status as MessageLog['status'],
  };
}

export async function listPlans(): Promise<Plan[]> {
  const db = getDb();
  const { data, error } = await db
    .from('plans')
    .select('id, name, months, fee, created_at')
    .order('months', { ascending: true })
    .order('fee', { ascending: true });
  if (error) throw new Error(`Failed to load plans: ${error.message}`);
  return (data ?? []).map((row) => mapPlan(row as Record<string, unknown>));
}

export async function listPeople(): Promise<Person[]> {
  const db = getDb();
  const { data, error } = await db
    .from('people')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to load people: ${error.message}`);
  return (data ?? []).map((row) => mapPerson(row as Record<string, unknown>));
}

export async function listInquiriesAndTrials(): Promise<Person[]> {
  const db = getDb();
  const { data, error } = await db
    .from('people')
    .select('*')
    .in('status', ['inquiry', 'trial'])
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to load inquiries: ${error.message}`);
  return (data ?? []).map((row) => mapPerson(row as Record<string, unknown>));
}

export async function listInactivePeople(): Promise<Person[]> {
  const db = getDb();
  const { data, error } = await db
    .from('people')
    .select('*')
    .eq('status', 'inactive')
    .order('deactivated_at', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to load inactive people: ${error.message}`);
  return (data ?? []).map((row) => mapPerson(row as Record<string, unknown>));
}

/**
 * Return set of keys (`personId|membershipId|kind`) where a manual WhatsApp chat
 * was opened today (IST).
 */
export async function listManualOpenedTodayKeys(today: string = todayIST()): Promise<string[]> {
  const db = getDb();
  // Start of today IST = YYYY-MM-DDT00:00:00+05:30
  const startUtc = new Date(`${today}T00:00:00+05:30`).toISOString();
  const endUtc = new Date(`${today}T23:59:59.999+05:30`).toISOString();
  const { data, error } = await db
    .from('message_log')
    .select('person_id, membership_id, kind')
    .eq('status', 'manual_opened')
    .gte('sent_at', startUtc)
    .lte('sent_at', endUtc);
  if (error) throw new Error(`Failed to load manual message log: ${error.message}`);
  return (data ?? []).map(
    (row) =>
      `${String(row.person_id)}|${row.membership_id ?? 'null'}|${String(row.kind)}`,
  );
}

export async function listMemberSummaries(today: string = todayIST()): Promise<MemberSummary[]> {
  const db = getDb();
  const { data, error } = await db.from('member_summary').select('*');
  if (error) throw new Error(`Failed to load member summary: ${error.message}`);
  const rows = (data ?? []).map((row) => mapSummary(row as Record<string, unknown>));
  return withDaysLeft(rows, today);
}

export async function getMemberDetail(personId: string): Promise<{
  person: Person;
  memberships: MemberSummary[];
  payments: Payment[];
  extensions: MembershipExtension[];
  personChanges: PersonChange[];
  messageLogs: MessageLog[];
} | null> {
  const db = getDb();
  const { data: personRow, error: personErr } = await db
    .from('people')
    .select('*')
    .eq('id', personId)
    .maybeSingle();
  if (personErr) throw new Error(`Failed to load person: ${personErr.message}`);
  if (!personRow) return null;

  const { data: summaryRows, error: sumErr } = await db
    .from('member_summary')
    .select('*')
    .eq('person_id', personId)
    .order('end_date', { ascending: false })
    .order('membership_id', { ascending: false });
  if (sumErr) throw new Error(`Failed to load memberships: ${sumErr.message}`);

  const memberships = withDaysLeft(
    (summaryRows ?? []).map((row) => mapSummary(row as Record<string, unknown>)),
    todayIST(),
  );
  const membershipIds = memberships.map((m) => m.membership_id);

  let payments: Payment[] = [];
  if (membershipIds.length > 0) {
    const { data: payRows, error: payErr } = await db
      .from('payments')
      .select('*')
      .in('membership_id', membershipIds)
      .order('paid_on', { ascending: false })
      .order('id', { ascending: false });
    if (payErr) throw new Error(`Failed to load payments: ${payErr.message}`);
    payments = (payRows ?? []).map((row) => mapPayment(row as Record<string, unknown>));
  }

  let extensions: MembershipExtension[] = [];
  const { data: extRows, error: extErr } = await db
    .from('gym_membership_extensions')
    .select('*')
    .eq('person_id', personId)
    .order('created_at', { ascending: false });
  if (!extErr && extRows) {
    extensions = extRows.map((row) => mapExtension(row as Record<string, unknown>));
  }

  let personChanges: PersonChange[] = [];
  const { data: chgRows, error: chgErr } = await db
    .from('person_changes')
    .select('*')
    .eq('person_id', personId)
    .order('changed_at', { ascending: false });
  if (!chgErr && chgRows) {
    personChanges = chgRows.map((row) => mapPersonChange(row as Record<string, unknown>));
  }

  const { data: logRows, error: logErr } = await db
    .from('message_log')
    .select('*')
    .eq('person_id', personId)
    .order('sent_at', { ascending: false });
  if (logErr) throw new Error(`Failed to load message log: ${logErr.message}`);

  return {
    person: mapPerson(personRow as Record<string, unknown>),
    memberships,
    payments,
    extensions,
    personChanges,
    messageLogs: (logRows ?? []).map((row) => mapMessageLog(row as Record<string, unknown>)),
  };
}

/**
 * Load all non-voided payments within an IST date range [from, to].
 * Includes inactive members' payments because collected money still counts.
 */
export async function listCollectionPayments(
  from: string,
  to: string,
): Promise<CollectionPaymentRow[]> {
  const db = getDb();
  const { data: payRows, error: payErr } = await db
    .from('payments')
    .select('id, membership_id, amount, paid_on, mode, note, is_voided')
    .gte('paid_on', from)
    .lte('paid_on', to)
    .eq('is_voided', false)
    .order('paid_on', { ascending: false })
    .order('id', { ascending: false });

  if (payErr) throw new Error(`Failed to load collections: ${payErr.message}`);
  const rows = payRows ?? [];
  if (rows.length === 0) return [];

  const membershipIds = Array.from(new Set(rows.map((r) => Number(r.membership_id))));
  const { data: summaries, error: sumErr } = await db
    .from('member_summary')
    .select('membership_id, person_id, member_code, person_name')
    .in('membership_id', membershipIds);

  if (sumErr) throw new Error(`Failed to load collection member info: ${sumErr.message}`);
  const memMap = new Map<number, { person_id: string; member_code: string; person_name: string }>();
  for (const s of summaries ?? []) {
    memMap.set(Number(s.membership_id), {
      person_id: String(s.person_id),
      member_code: String(s.member_code),
      person_name: String(s.person_name),
    });
  }

  return rows.map((r) => {
    const info = memMap.get(Number(r.membership_id));
    return {
      id: toNumber(r.id),
      membership_id: toNumber(r.membership_id),
      person_id: info?.person_id ?? '',
      member_code: info?.member_code ?? '—',
      person_name: info?.person_name ?? '—',
      amount: toNumber(r.amount),
      paid_on: String(r.paid_on),
      mode: r.mode as CollectionPaymentRow['mode'],
      note: r.note ? String(r.note) : null,
    };
  });
}

/** Quick totals for Dashboard cards (non-voided payments, all members incl. inactive). */
export async function getCollectionTotals(today: string = todayIST()): Promise<{
  todayTotal: number;
  monthTotal: number;
}> {
  const monthStart = `${today.slice(0, 7)}-01`;
  const rows = await listCollectionPayments(monthStart, today);
  let todayTotal = 0;
  let monthTotal = 0;
  for (const row of rows) {
    monthTotal += row.amount;
    if (row.paid_on === today) todayTotal += row.amount;
  }
  return {
    todayTotal: Math.round(todayTotal * 100) / 100,
    monthTotal: Math.round(monthTotal * 100) / 100,
  };
}

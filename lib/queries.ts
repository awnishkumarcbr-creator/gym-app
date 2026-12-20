import 'server-only';

import { getDb } from './db';
import { todayIST } from './date';
import { withDaysLeft } from './members';
import type {
  MemberSummary,
  Membership,
  MessageLog,
  Payment,
  Person,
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
    created_at: String(row.created_at),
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
    messageLogs: (logRows ?? []).map((row) => mapMessageLog(row as Record<string, unknown>)),
  };
}

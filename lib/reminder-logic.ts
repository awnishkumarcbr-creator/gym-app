/**
 * Pure reminder planning: decide WHICH WhatsApp messages should be sent today.
 * The server-only runner in lib/reminders.ts fetches data, calls this, then sends.
 */

import { diffDays } from './date';
import { pickCurrentMemberships } from './members';
import type {
  MemberSummary,
  MessageKind,
  MessageLog,
  Person,
  ReminderCandidate,
} from './types';

type LogKeyInput = Pick<MessageLog, 'person_id' | 'membership_id' | 'kind'>;

function logKey(personId: string, membershipId: number | null, kind: MessageKind): string {
  return `${personId}|${membershipId ?? 'null'}|${kind}`;
}

const EXPIRY_DAYS = [5, 2, 1] as const;

export type ReminderSelectionInput = {
  summaries: MemberSummary[];
  people: Pick<
    Person,
    'id' | 'name' | 'mobile' | 'language' | 'status' | 'trial_end'
  >[];
  logs: LogKeyInput[];
  today: string;
  /** Set to false to leave out due_reminder messages. */
  remindDues: boolean;
};

/**
 * Rules:
 *  - expiry_5 / expiry_2 / expiry_1: the person's CURRENT membership ends in exactly
 *    5, 2 or 1 days.
 *  - trial_followup: status is still 'trial', trial_end is before today, the person has
 *    no membership, and no follow-up was logged before.
 *  - due_reminder (optional): current membership is active and has outstanding dues.
 *  - Anyone already in message_log for that (person, membership, kind) is skipped,
 *    regardless of whether the earlier attempt was sent or failed.
 */
export function selectReminderCandidates(input: ReminderSelectionInput): ReminderCandidate[] {
  const { summaries, people, logs, today, remindDues } = input;
  const logged = new Set(logs.map((l) => logKey(l.person_id, l.membership_id, l.kind)));
  const hasLogged = (personId: string, membershipId: number | null, kind: MessageKind) =>
    logged.has(logKey(personId, membershipId, kind));

  const activeSummaries = summaries.filter((row) => row.person_status !== 'inactive');
  const activePeople = people.filter((p) => p.status !== 'inactive');

  const current = pickCurrentMemberships(activeSummaries);
  const candidates: ReminderCandidate[] = [];

  // 1. Expiry reminders, most urgent first.
  const expiryCandidates: { days: number; row: MemberSummary }[] = [];
  for (const row of current) {
    const days = diffDays(today, row.end_date);
    if ((EXPIRY_DAYS as readonly number[]).includes(days)) {
      expiryCandidates.push({ days, row });
    }
  }
  expiryCandidates.sort(
    (a, b) =>
      a.days - b.days ||
      a.row.person_name.localeCompare(b.row.person_name, 'en', { sensitivity: 'base' }),
  );
  for (const { days, row } of expiryCandidates) {
    const kind = `expiry_${days}` as MessageKind;
    if (hasLogged(row.person_id, row.membership_id, kind)) continue;
    candidates.push({
      kind: kind as ReminderCandidate['kind'],
      person_id: row.person_id,
      person_name: row.person_name,
      mobile: row.mobile,
      language: row.language,
      membership_id: row.membership_id,
      plan_name: row.plan_name,
      end_date: row.end_date,
    });
  }

  // 2. Trial follow-ups for trials that ended on a previous day.
  const peopleWithMembership = new Set(activeSummaries.map((row) => row.person_id));
  const trialPeople = activePeople
    .filter(
      (p) =>
        p.status === 'trial' &&
        p.trial_end !== null &&
        p.trial_end < today &&
        !peopleWithMembership.has(p.id) &&
        !hasLogged(p.id, null, 'trial_followup'),
    )
    .sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
    );
  for (const p of trialPeople) {
    candidates.push({
      kind: 'trial_followup',
      person_id: p.id,
      person_name: p.name,
      mobile: p.mobile,
      language: p.language,
      membership_id: null,
    });
  }

  // 3. Optional due reminders for active memberships. Once per membership.
  if (remindDues) {
    const dueRows = current
      .filter((row) => diffDays(today, row.end_date) >= 0 && row.due > 0.004)
      .filter((row) => !hasLogged(row.person_id, row.membership_id, 'due_reminder'))
      .sort((a, b) => b.due - a.due || a.person_name.localeCompare(b.person_name));
    for (const row of dueRows) {
      candidates.push({
        kind: 'due_reminder',
        person_id: row.person_id,
        person_name: row.person_name,
        mobile: row.mobile,
        language: row.language,
        membership_id: row.membership_id,
        plan_name: row.plan_name,
        end_date: row.end_date,
        due: row.due,
      });
    }
  }

  return candidates;
}

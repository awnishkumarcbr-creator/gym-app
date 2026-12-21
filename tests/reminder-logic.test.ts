import { describe, expect, it } from 'vitest';
import { selectReminderCandidates } from '@/lib/reminder-logic';
import type { MemberSummary, Person } from '@/lib/types';

const TODAY = '2026-12-20';

function row(overrides: Partial<MemberSummary>): MemberSummary {
  return {
    membership_id: 1,
    person_id: 'p1',
    member_code: 'GYM-0001',
    person_name: 'Amit',
    mobile: '+919800000001',
    language: 'hi',
    person_status: 'member',
    plan_id: 1,
    plan_name: 'Monthly',
    start_date: '2026-11-25',
    end_date: '2026-12-25',
    total_fee: 1000,
    paid: 1000,
    due: 0,
    days_left: 5,
    is_overdue: false,
    overdue_days: 0,
    deactivated_at: null,
    deactivation_reason: null,
    mobile_verified: false,
    created_at: '2026-11-25T00:00:00Z',
    ...overrides,
  };
}

function person(overrides: Partial<Person>): Person {
  return {
    id: 'x',
    member_code: 'GYM-0100',
    name: 'Trial Person',
    mobile: '+919800000100',
    dob: null,
    address: null,
    aadhaar_last4: null,
    status: 'trial',
    trial_start: '2026-12-15',
    trial_end: '2026-12-17',
    language: 'en',
    consent: true,
    mobile_verified: false,
    deactivated_at: null,
    deactivation_reason: null,
    created_at: '2026-12-15T00:00:00Z',
    ...overrides,
  };
}

describe('selectReminderCandidates', () => {
  it('selects memberships ending in exactly 5, 2 and 1 days', () => {
    const summaries = [
      row({ membership_id: 1, person_id: 'p1', end_date: '2026-12-25' }), // 5
      row({ membership_id: 2, person_id: 'p2', end_date: '2026-12-22' }), // 2
      row({ membership_id: 3, person_id: 'p3', end_date: '2026-12-21' }), // 1
      row({ membership_id: 4, person_id: 'p4', end_date: '2026-12-24' }), // 4
      row({ membership_id: 5, person_id: 'p5', end_date: '2026-12-26' }), // 6
      row({ membership_id: 6, person_id: 'p6', end_date: '2026-12-20' }), // 0
      row({ membership_id: 7, person_id: 'p7', end_date: '2026-12-19' }), // -1
    ];
    const out = selectReminderCandidates({
      summaries,
      people: [],
      logs: [],
      today: TODAY,
      remindDues: false,
    });
    expect(out.map((c) => [c.person_id, c.kind])).toEqual([
      ['p3', 'expiry_1'],
      ['p2', 'expiry_2'],
      ['p1', 'expiry_5'],
    ]);
    expect(out[2]).toMatchObject({
      membership_id: 1,
      plan_name: 'Monthly',
      end_date: '2026-12-25',
      language: 'hi',
    });
  });

  it('skips anyone already logged for that kind, even if the earlier attempt failed', () => {
    const summaries = [row({ person_id: 'p1', membership_id: 1, end_date: '2026-12-25' })];
    const logs = [
      { person_id: 'p1', membership_id: 1, kind: 'expiry_5' as const },
      { person_id: 'p1', membership_id: 1, kind: 'welcome' as const },
    ];
    expect(
      selectReminderCandidates({ summaries, people: [], logs, today: TODAY, remindDues: false }),
    ).toEqual([]);
    // A log for a different membership does not block the current membership.
    const otherLogs = [{ person_id: 'p1', membership_id: 99, kind: 'expiry_5' as const }];
    expect(
      selectReminderCandidates({
        summaries,
        people: [],
        logs: otherLogs,
        today: TODAY,
        remindDues: false,
      }),
    ).toHaveLength(1);
  });

  it('only uses the current membership (a renewed member is not reminded about the old one)', () => {
    const summaries = [
      row({ membership_id: 1, end_date: '2026-12-22' }),
      row({ membership_id: 2, end_date: '2027-03-22', plan_name: 'Quarterly' }),
    ];
    const out = selectReminderCandidates({
      summaries,
      people: [],
      logs: [],
      today: TODAY,
      remindDues: false,
    });
    expect(out).toEqual([]);
  });

  it('adds a trial_followup for ended trials without a membership', () => {
    const people = [
      person({ id: 't1', name: 'Ended Trial', trial_end: '2026-12-19' }),
      person({ id: 't2', name: 'Ends Today', trial_end: '2026-12-20' }),
      person({ id: 't3', name: 'Still Active', trial_end: '2026-12-21' }),
      person({ id: 't4', name: 'Already Member', status: 'member', trial_end: '2026-12-19' }),
      person({ id: 't5', name: 'Logged Trial', trial_end: '2026-12-18' }),
      // Inconsistent data: status still 'trial' but has a membership -> not "not yet a member".
      person({ id: 'p1', name: 'Has Membership', trial_end: '2026-12-18' }),
    ];
    const logs = [{ person_id: 't5', membership_id: null, kind: 'trial_followup' as const }];
    const out = selectReminderCandidates({
      summaries: [row({ person_id: 'p1', end_date: '2027-01-20' })],
      people,
      logs,
      today: TODAY,
      remindDues: false,
    });
    expect(out.map((c) => c.person_id)).toEqual(['t1']);
    expect(out[0]).toMatchObject({ kind: 'trial_followup', membership_id: null });
  });

  it('adds due reminders for active memberships with dues, once per membership', () => {
    const summaries = [
      row({ membership_id: 1, person_id: 'p1', end_date: '2026-12-25', due: 400 }),
      row({ membership_id: 2, person_id: 'p2', end_date: '2026-12-22', due: 600 }),
      row({ membership_id: 3, person_id: 'p3', end_date: '2026-12-19', due: 100 }), // expired
      row({ membership_id: 4, person_id: 'p4', end_date: '2026-12-28', due: 0 }),
      row({ membership_id: 5, person_id: 'p5', end_date: '2026-12-29', due: 50 }), // logged
    ];
    const logs = [{ person_id: 'p5', membership_id: 5, kind: 'due_reminder' as const }];

    const out = selectReminderCandidates({
      summaries,
      people: [],
      logs,
      today: TODAY,
      remindDues: true,
    });
    const dues = out.filter((c) => c.kind === 'due_reminder');
    expect(dues.map((c) => [c.person_id, c.due])).toEqual([
      ['p2', 600],
      ['p1', 400],
    ]);
    // p1 expiry_5 + due_reminder, p2 expiry_2 + due_reminder
    expect(out.map((c) => c.kind)).toEqual([
      'expiry_2',
      'expiry_5',
      'due_reminder',
      'due_reminder',
    ]);
  });

  it('omits due reminders when remindDues is false', () => {
    const summaries = [row({ end_date: '2026-12-28', due: 400 })];
    const out = selectReminderCandidates({
      summaries,
      people: [],
      logs: [],
      today: TODAY,
      remindDues: false,
    });
    expect(out).toEqual([]);
  });
});

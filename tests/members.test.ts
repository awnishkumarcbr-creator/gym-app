import { describe, expect, it } from 'vitest';
import {
  computeDashboard,
  filterMembers,
  filterPeople,
  pickCurrentMemberships,
  searchMembers,
  trialDaysLeft,
  withDaysLeft,
} from '@/lib/members';
import type { MemberSummary, Person } from '@/lib/types';

function summary(overrides: Partial<MemberSummary>): MemberSummary {
  return {
    membership_id: 1,
    person_id: 'p1',
    member_code: 'GYM-0001',
    person_name: 'Amit Sharma',
    mobile: '+919800000001',
    language: 'hi',
    person_status: 'member',
    plan_id: 1,
    plan_name: 'Monthly',
    start_date: '2026-12-01',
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
    created_at: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

const rows: MemberSummary[] = [
  summary({}), // Amit: 5 days left, paid
  summary({
    membership_id: 2,
    person_id: 'p2',
    member_code: 'GYM-0002',
    person_name: 'Bhavna Rao',
    mobile: '+919800000002',
    end_date: '2026-12-20',
    total_fee: 1000,
    paid: 400,
    due: 600,
    days_left: 0,
  }), // ends today, dues
  summary({
    membership_id: 3,
    person_id: 'p3',
    member_code: 'GYM-0003',
    person_name: 'Chitra Iyer',
    mobile: '+919800000003',
    plan_name: 'Quarterly',
    end_date: '2026-12-19',
    total_fee: 2700,
    paid: 2700,
    due: 0,
    days_left: -1,
  }), // expired, no dues
  summary({
    membership_id: 4,
    person_id: 'p4',
    member_code: 'GYM-0004',
    person_name: 'Deepak Nair',
    mobile: '+919800000004',
    end_date: '2027-01-30',
    total_fee: 2000,
    paid: 2500,
    due: -500,
    days_left: 41,
  }), // advance, not expiring
  summary({
    membership_id: 5,
    person_id: 'p5',
    member_code: 'GYM-0005',
    person_name: 'Ekta Singh',
    mobile: '+919800000005',
    end_date: '2026-12-28',
    total_fee: 1000,
    paid: 1000,
    due: 0,
    days_left: 8,
  }), // 8 days left -> not "expiring soon"
];

describe('pickCurrentMemberships', () => {
  it('keeps the furthest-ending membership per person and sorts by name', () => {
    const all = [
      ...rows,
      // Amit renewed: the old membership ends later? no, make a newer one that ends later.
      summary({ membership_id: 10, person_id: 'p1', end_date: '2027-03-31', days_left: 101 }),
      // Same end_date: the higher membership id wins.
      summary({ membership_id: 11, person_id: 'p1', end_date: '2027-03-31', days_left: 101 }),
    ];
    const current = pickCurrentMemberships(all);
    expect(current.map((r) => r.person_name)).toEqual([
      'Amit Sharma',
      'Bhavna Rao',
      'Chitra Iyer',
      'Deepak Nair',
      'Ekta Singh',
    ]);
    const amit = current.find((r) => r.person_id === 'p1');
    expect(amit?.membership_id).toBe(11);
  });

  it('handles an empty list', () => {
    expect(pickCurrentMemberships([])).toEqual([]);
  });
});

describe('member filters', () => {
  it('filters expiring within 0..7 days inclusive', () => {
    expect(filterMembers(rows, 'expiring').map((r) => r.person_name)).toEqual([
      'Amit Sharma',
      'Bhavna Rao',
    ]);
  });
  it('filters positive dues only', () => {
    expect(filterMembers(rows, 'dues').map((r) => r.person_name)).toEqual(['Bhavna Rao']);
  });
  it('filters expired memberships', () => {
    expect(filterMembers(rows, 'expired').map((r) => r.person_name)).toEqual(['Chitra Iyer']);
  });
  it('returns everything for all', () => {
    expect(filterMembers(rows, 'all')).toHaveLength(5);
  });
});

describe('search', () => {
  it('matches name case-insensitively', () => {
    expect(searchMembers(rows, 'bhavna').map((r) => r.person_id)).toEqual(['p2']);
  });
  it('matches member code and plan', () => {
    expect(searchMembers(rows, 'gym-0003').map((r) => r.person_id)).toEqual(['p3']);
    expect(searchMembers(rows, 'quarter').map((r) => r.person_id)).toEqual(['p3']);
  });
  it('matches mobile digits even with spaces or +91', () => {
    expect(searchMembers(rows, '+91 98000 00004').map((r) => r.person_id)).toEqual(['p4']);
    expect(searchMembers(rows, '9800000005').map((r) => r.person_id)).toEqual(['p5']);
  });
  it('returns all rows for a blank query', () => {
    expect(searchMembers(rows, '   ')).toHaveLength(5);
  });
  it('searches people by name, code and mobile', () => {
    const people = [
      { name: 'Rohan Verma', member_code: 'GYM-0010', mobile: '+919812345678' },
      { name: 'Sneha Patil', member_code: 'GYM-0011', mobile: '+919812345679' },
    ];
    expect(filterPeople(people, 'rohan')).toHaveLength(1);
    expect(filterPeople(people, '0011')[0].name).toBe('Sneha Patil');
    expect(filterPeople(people, '98123 45678')[0].name).toBe('Rohan Verma');
    expect(filterPeople(people, '')).toHaveLength(2);
  });
});

describe('withDaysLeft and dashboard', () => {
  it('recomputes days left against today', () => {
    const updated = withDaysLeft(rows, '2026-12-22');
    expect(updated.find((r) => r.person_id === 'p1')?.days_left).toBe(3);
    expect(updated.find((r) => r.person_id === 'p3')?.days_left).toBe(-3);
  });

  it('computes all five dashboard numbers', () => {
    const people: Pick<Person, 'status' | 'trial_end'>[] = [
      { status: 'inquiry', trial_end: null },
      { status: 'inquiry', trial_end: null },
      { status: 'trial', trial_end: '2026-12-20' }, // active on the last day
      { status: 'trial', trial_end: '2026-12-21' },
      { status: 'trial', trial_end: '2026-12-19' }, // ended
      { status: 'member', trial_end: null },
      { status: 'expired', trial_end: null },
    ];
    const stats = computeDashboard(rows, people, '2026-12-20');
    expect(stats).toEqual({
      newInquiries: 2,
      activeTrials: 2,
      activeMembers: 4, // everyone except Chitra (expired)
      expiringSoon: 2,
      overdueCount: 1, // Chitra
      inactiveCount: 0,
      totalDues: 600, // negative due is not counted; old memberships would still count
      activeDues: 600,
      overdueDues: 0,
      inactiveUnpaid: 0,
    });
  });

  it('counts dues on old memberships in totalDues', () => {
    const all = [
      ...rows,
      summary({ membership_id: 9, person_id: 'p1', end_date: '2026-11-30', due: 250, paid: 750 }),
    ];
    const stats = computeDashboard(all, [], '2026-12-20');
    expect(stats.totalDues).toBe(850);
    expect(stats.activeMembers).toBe(4);
  });
});

describe('trialDaysLeft', () => {
  it('returns null without dates and signed days otherwise', () => {
    expect(trialDaysLeft({ trial_end: null }, '2026-12-20')).toBeNull();
    expect(trialDaysLeft({ trial_end: '2026-12-22' }, '2026-12-20')).toBe(2);
    expect(trialDaysLeft({ trial_end: '2026-12-19' }, '2026-12-20')).toBe(-1);
  });
});

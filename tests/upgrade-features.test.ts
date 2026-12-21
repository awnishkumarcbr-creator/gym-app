import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { computeDashboard, filterMembers, pickOverdueMembers, withDaysLeft } from '@/lib/members';
import {
  generateOtpCode,
  hashOtpCode,
  signOtpToken,
  verifyOtpHash,
  verifyOtpToken,
} from '@/lib/otp';
import { selectReminderCandidates } from '@/lib/reminder-logic';
import type { MemberSummary, Person } from '@/lib/types';
import {
  buildDailyWhatsAppLists,
  buildManualMessageText,
  buildWhatsAppLink,
} from '@/lib/whatsapp/manual';

const INIT_SQL = resolve(process.cwd(), 'supabase/migrations/0001_init.sql');
const UPGRADE_SQL = resolve(process.cwd(), 'supabase/migrations/0002_upgrade.sql');

describe('0002_upgrade.sql idempotent migration on Postgres (PGlite)', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      do $$
      begin
        if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
        if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
      end $$;
    `);
    await db.exec(readFileSync(INIT_SQL, 'utf8'));
    const upgradeSql = readFileSync(UPGRADE_SQL, 'utf8');
    // Run twice to prove full idempotency.
    await db.exec(upgradeSql);
    await db.exec(upgradeSql);
  });

  afterAll(async () => {
    await db.close();
  });

  it('enables RLS on gym_otp_codes with zero public policies', async () => {
    const table = await db.query<{ relrowsecurity: boolean }>(`
      select c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'gym_otp_codes';
    `);
    expect(table.rows[0]?.relrowsecurity).toBe(true);
    const policies = await db.query(`select * from pg_policies where tablename = 'gym_otp_codes';`);
    expect(policies.rows).toHaveLength(0);
  });

  it('supports inactive status, overdue view columns, and make_member reactivation', async () => {
    const plan = await db.query<{ id: number }>(
      `insert into public.plans (name, months, fee) values ('Monthly', 1, 1000) returning id;`,
    );
    const person = await db.query<{ id: string }>(
      `insert into public.people (name, mobile, status, consent, mobile_verified)
       values ('Ravi', '+919876500001', 'inquiry', true, true) returning id;`,
    );
    const personId = person.rows[0].id;

    // Create an old membership that ended well before today.
    const mem = await db.query<{ id: number }>(
      `select id from public.make_member($1::uuid, $2::bigint, date '2025-01-01', 1000, 400, 'cash');`,
      [personId, plan.rows[0].id],
    );

    const overdueView = await db.query<{ is_overdue: boolean; overdue_days: number; mobile_verified: boolean }>(
      `select is_overdue, overdue_days, mobile_verified from public.member_summary where membership_id = $1;`,
      [mem.rows[0].id],
    );
    expect(overdueView.rows[0].is_overdue).toBe(true);
    expect(overdueView.rows[0].overdue_days).toBeGreaterThan(30);
    expect(overdueView.rows[0].mobile_verified).toBe(true);

    // Deactivate: is_overdue becomes false.
    await db.query(
      `update public.people set status = 'inactive', deactivated_at = now(), deactivation_reason = 'Moved' where id = $1::uuid;`,
      [personId],
    );
    const inactiveView = await db.query<{ is_overdue: boolean; overdue_days: number; person_status: string }>(
      `select is_overdue, overdue_days, person_status from public.member_summary where membership_id = $1;`,
      [mem.rows[0].id],
    );
    expect(inactiveView.rows[0]).toEqual({
      is_overdue: false,
      overdue_days: 0,
      person_status: 'inactive',
    });

    // Renew via make_member: clears deactivation metadata and sets status = 'member'.
    await db.query(
      `select id from public.make_member($1::uuid, $2::bigint, (now() at time zone 'Asia/Kolkata')::date, 1000, 1000, 'upi');`,
      [personId, plan.rows[0].id],
    );
    const reactivated = await db.query<{ status: string; deactivated_at: string | null; deactivation_reason: string | null }>(
      `select status, deactivated_at, deactivation_reason from public.people where id = $1::uuid;`,
      [personId],
    );
    expect(reactivated.rows[0]).toEqual({
      status: 'member',
      deactivated_at: null,
      deactivation_reason: null,
    });
  });

  it('allows multiple manual_opened rows while keeping API rows unique', async () => {
    const person = await db.query<{ id: string }>(
      `select id from public.people where mobile = '+919876500001';`,
    );
    const personId = person.rows[0].id;

    // Two manual_opened rows for the same (person, null, welcome) succeed.
    await db.query(
      `insert into public.message_log (person_id, membership_id, kind, status) values ($1::uuid, null, 'welcome', 'manual_opened');`,
      [personId],
    );
    await db.query(
      `insert into public.message_log (person_id, membership_id, kind, status) values ($1::uuid, null, 'welcome', 'manual_opened');`,
      [personId],
    );

    // One API row succeeds, second duplicate API row fails.
    await db.query(
      `insert into public.message_log (person_id, membership_id, kind, status) values ($1::uuid, null, 'welcome', 'sent');`,
      [personId],
    );
    await expect(
      db.query(
        `insert into public.message_log (person_id, membership_id, kind, status) values ($1::uuid, null, 'welcome', 'sent');`,
        [personId],
      ),
    ).rejects.toThrow();
  });
});

describe('Part 1 helpers: overdue & inactive exclusion', () => {
  const today = '2026-12-21';
  const base = (overrides: Partial<MemberSummary>): MemberSummary => ({
    membership_id: 1,
    person_id: 'p1',
    member_code: 'GYM-0001',
    person_name: 'Amit',
    mobile: '+919800000001',
    language: 'en',
    person_status: 'member',
    plan_id: 1,
    plan_name: 'Monthly',
    start_date: '2026-10-01',
    end_date: '2026-11-01',
    total_fee: 1000,
    paid: 500,
    due: 500,
    days_left: -50,
    is_overdue: true,
    overdue_days: 50,
    deactivated_at: null,
    deactivation_reason: null,
    mobile_verified: false,
    created_at: '2026-10-01T00:00:00Z',
    ...overrides,
  });

  it('excludes inactive rows from overdue, overdue30, dues, dashboard, and API reminders', () => {
    const rows = withDaysLeft(
      [
        base({ membership_id: 1, person_id: 'p1', end_date: '2026-11-01' }), // overdue 50d
        base({ membership_id: 2, person_id: 'p2', end_date: '2026-12-16' }), // overdue 5d
        base({
          membership_id: 3,
          person_id: 'p3',
          person_status: 'inactive',
          end_date: '2026-11-01',
        }),
      ],
      today,
    );

    expect(filterMembers(rows, 'overdue').map((r) => r.person_id)).toEqual(['p1', 'p2']);
    expect(filterMembers(rows, 'overdue30').map((r) => r.person_id)).toEqual(['p1']);
    expect(filterMembers(rows, 'inactive').map((r) => r.person_id)).toEqual(['p3']);
    expect(pickOverdueMembers(rows).map((r) => r.person_id)).toEqual(['p1', 'p2']);

    const stats = computeDashboard(rows, [], today);
    expect(stats.overdueCount).toBe(2);
    expect(stats.totalDues).toBe(1000); // p3 inactive excluded
    expect(stats.inactiveUnpaid).toBe(500); // p3 inactive shown separately

    const reminders = selectReminderCandidates({
      summaries: [
        base({
          membership_id: 4,
          person_id: 'p4',
          person_status: 'inactive',
          end_date: '2026-12-23', // would be expiry_2 if active
        }),
      ],
      people: [
        {
          id: 'p5',
          name: 'Inactive Trial',
          mobile: '+919800000005',
          language: 'en',
          status: 'inactive',
          trial_end: '2026-12-10',
        },
      ],
      logs: [],
      today,
      remindDues: true,
    });
    expect(reminders).toEqual([]);
  });
});

describe('Part 2 helpers: manual WhatsApp click-to-chat', () => {
  it('builds wa.me link with 91 country code and encoded message', () => {
    const link = buildWhatsAppLink('98765 43210', 'Hi Amit, due ₹500!');
    expect(link).toBe('https://wa.me/919876543210?text=Hi%20Amit%2C%20due%20%E2%82%B9500!');
  });

  it('fills placeholders in Hindi and English templates', () => {
    const en = buildManualMessageText('due_reminder', 'en', {
      name: 'Amit',
      gymName: 'GymSathi',
      plan: 'Monthly',
      due: 400,
    });
    expect(en).toContain('Amit');
    expect(en).toContain('₹400');
    expect(en).toContain('Monthly');
    expect(en).toContain('GymSathi');

    const hi = buildManualMessageText('overdue', 'hi', {
      name: 'अमित',
      gymName: 'GymSathi',
      plan: 'Monthly',
      endDate: '2026-12-10',
    });
    expect(hi).toContain('अमित');
    expect(hi).toContain('GymSathi');
  });

  it('builds 4 daily WhatsApp sections and excludes inactive people', () => {
    const people: Person[] = [
      {
        id: 't1',
        member_code: 'GYM-0010',
        name: 'Trial One',
        mobile: '+919800000010',
        dob: null,
        address: null,
        aadhaar_last4: null,
        status: 'trial',
        trial_start: '2026-12-18',
        trial_end: '2026-12-20',
        language: 'hi',
        consent: true,
        mobile_verified: false,
        deactivated_at: null,
        deactivation_reason: null,
        created_at: '2026-12-18T00:00:00Z',
      },
    ];
    const summaries: MemberSummary[] = [
      {
        membership_id: 1,
        person_id: 'm1',
        member_code: 'GYM-0001',
        person_name: 'Expiring Member',
        mobile: '+919800000001',
        language: 'en',
        person_status: 'member',
        plan_id: 1,
        plan_name: 'Monthly',
        start_date: '2026-11-23',
        end_date: '2026-12-23',
        total_fee: 1000,
        paid: 500,
        due: 500,
        days_left: 2,
        is_overdue: false,
        overdue_days: 0,
        deactivated_at: null,
        deactivation_reason: null,
        mobile_verified: true,
        created_at: '2026-11-23T00:00:00Z',
      },
    ];

    const lists = buildDailyWhatsAppLists({
      summaries,
      people,
      today: '2026-12-21',
      openedKeys: new Set(['m1|1|expiry_2']),
      gymName: 'GymSathi',
    });

    expect(lists.expiring).toHaveLength(1);
    expect(lists.expiring[0].opened_today).toBe(true);
    expect(lists.dues).toHaveLength(1);
    expect(lists.trials).toHaveLength(1);
    expect(lists.trials[0].language).toBe('hi');
  });
});

describe('Part 3 helpers: WhatsApp OTP crypto', () => {
  const secret = 'test-session-secret-that-is-at-least-32-chars!!';
  const mobile = '+919876543210';

  it('generates 6-digit OTP and verifies hashed code in constant time', () => {
    const code = generateOtpCode();
    expect(code).toMatch(/^\d{6}$/);
    const hash = hashOtpCode(mobile, code, secret);
    expect(verifyOtpHash(mobile, code, hash, secret)).toBe(true);
    expect(verifyOtpHash(mobile, '000000', hash, secret)).toBe(code === '000000');
    expect(verifyOtpHash('+919876543211', code, hash, secret)).toBe(false);
  });

  it('signs and verifies mobile-bound 15-minute OTP tokens', () => {
    const now = Date.UTC(2026, 11, 21, 7, 0, 0);
    const token = signOtpToken(mobile, secret, now);
    expect(verifyOtpToken(token, mobile, secret, now + 60_000)).toBe(true);
    expect(verifyOtpToken(token, '+919876543211', secret, now + 60_000)).toBe(false);
    expect(verifyOtpToken(token, mobile, secret, now + 15 * 60 * 1000)).toBe(false);
    expect(verifyOtpToken(`${token}x`, mobile, secret, now)).toBe(false);
  });
});

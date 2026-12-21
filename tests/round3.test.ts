import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPresetRange, summarizeCollections } from '@/lib/collections';
import { computeDashboard } from '@/lib/members';
import { buildWhatsAppTemplate } from '@/lib/whatsapp/config';
import { buildManualMessageText } from '@/lib/whatsapp/manual';
import type { MemberSummary } from '@/lib/types';

const SQL_1 = resolve(process.cwd(), 'supabase/migrations/0001_init.sql');
const SQL_2 = resolve(process.cwd(), 'supabase/migrations/0002_upgrade.sql');
const SQL_3 = resolve(process.cwd(), 'supabase/migrations/0003_settings_extensions_collections.sql');

describe('0003_settings_extensions_collections.sql on Postgres (PGlite)', () => {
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
    await db.exec(readFileSync(SQL_1, 'utf8'));
    await db.exec(readFileSync(SQL_2, 'utf8'));
    const sql3 = readFileSync(SQL_3, 'utf8');
    // Execute twice to prove idempotency.
    await db.exec(sql3);
    await db.exec(sql3);
  });

  afterAll(async () => {
    await db.close();
  });

  it('seeds single-row gym_settings and enables RLS with zero public policies on new tables', async () => {
    const settings = await db.query<{ id: number; gym_name: string }>(
      `select id, gym_name from public.gym_settings;`,
    );
    expect(settings.rows).toEqual([{ id: 1, gym_name: 'GymSathi' }]);

    const rls = await db.query<{ relname: string; relrowsecurity: boolean }>(`
      select c.relname, c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname in ('gym_settings', 'gym_membership_extensions')
      order by c.relname;
    `);
    expect(rls.rows).toEqual([
      { relname: 'gym_membership_extensions', relrowsecurity: true },
      { relname: 'gym_settings', relrowsecurity: true },
    ]);
    const policies = await db.query(
      `select * from pg_policies where tablename in ('gym_settings', 'gym_membership_extensions');`,
    );
    expect(policies.rows).toHaveLength(0);
  });

  it('calculates fee 500, paid 300 -> due 200 and excludes voided payments from member_summary', async () => {
    const plan = await db.query<{ id: number }>(
      `insert into public.plans (name, months, fee) values ('Basic', 1, 500) returning id;`,
    );
    const person = await db.query<{ id: string }>(
      `insert into public.people (name, mobile, status, consent)
       values ('Suresh', '+919876511111', 'inquiry', true) returning id;`,
    );
    const mem = await db.query<{ id: number }>(
      `select id from public.make_member($1::uuid, $2::bigint, date '2026-12-01', 500, 300, 'cash');`,
      [person.rows[0].id, plan.rows[0].id],
    );
    const membershipId = mem.rows[0].id;

    // Due must be 200 after paying 300 of 500.
    const s1 = await db.query<{ paid: string; due: string }>(
      `select paid::text, due::text from public.member_summary where membership_id = $1;`,
      [membershipId],
    );
    expect(s1.rows[0]).toEqual({ paid: '300.00', due: '200.00' });

    // Record second partial payment of 200 -> due becomes 0.
    const p2 = await db.query<{ id: number }>(
      `insert into public.payments (membership_id, amount, paid_on, mode, note)
       values ($1, 200, date '2026-12-10', 'upi', 'Final balance') returning id;`,
      [membershipId],
    );
    const s2 = await db.query<{ paid: string; due: string }>(
      `select paid::text, due::text from public.member_summary where membership_id = $1;`,
      [membershipId],
    );
    expect(s2.rows[0]).toEqual({ paid: '500.00', due: '0.00' });

    // Soft-void second payment -> due goes back to 200 automatically!
    await db.query(
      `update public.payments set is_voided = true, voided_at = now(), void_reason = 'Duplicate' where id = $1;`,
      [p2.rows[0].id],
    );
    const s3 = await db.query<{ paid: string; due: string }>(
      `select paid::text, due::text from public.member_summary where membership_id = $1;`,
      [membershipId],
    );
    expect(s3.rows[0]).toEqual({ paid: '300.00', due: '200.00' });
  });

  it('extends memberships atomically and logs extension history', async () => {
    const person = await db.query<{ id: string }>(
      `select id from public.people where mobile = '+919876511111';`,
    );
    const mem = await db.query<{ id: number; end_date: string }>(
      `select id, end_date::text from public.memberships where person_id = $1::uuid limit 1;`,
      [person.rows[0].id],
    );
    const membershipId = mem.rows[0].id;

    // Invalid days rejected.
    await expect(
      db.query(`select * from public.extend_membership($1, 0, 'bad');`, [membershipId]),
    ).rejects.toThrow();
    await expect(
      db.query(`select * from public.extend_membership($1, 366, 'bad');`, [membershipId]),
    ).rejects.toThrow();

    const ext = await db.query<{ days: number; old_end_date: string; new_end_date: string; reason: string }>(
      `select days, old_end_date::text, new_end_date::text, reason
       from public.extend_membership($1, 10, 'Absent');`,
      [membershipId],
    );
    expect(ext.rows[0]).toEqual({
      days: 10,
      old_end_date: '2027-01-01',
      new_end_date: '2027-01-11',
      reason: 'Absent',
    });
  });

  it('allows multiple transactional payment_received API logs per membership', async () => {
    const person = await db.query<{ id: string }>(
      `select id from public.people where mobile = '+919876511111';`,
    );
    const mem = await db.query<{ id: number }>(
      `select id from public.memberships where person_id = $1::uuid limit 1;`,
      [person.rows[0].id],
    );

    await db.query(
      `insert into public.message_log (person_id, membership_id, kind, status)
       values ($1::uuid, $2, 'payment_received', 'sent');`,
      [person.rows[0].id, mem.rows[0].id],
    );
    await db.query(
      `insert into public.message_log (person_id, membership_id, kind, status)
       values ($1::uuid, $2, 'payment_received', 'sent');`,
      [person.rows[0].id, mem.rows[0].id],
    );
    const count = await db.query<{ count: string }>(
      `select count(*)::text from public.message_log where kind = 'payment_received' and membership_id = $1;`,
      [mem.rows[0].id],
    );
    expect(count.rows[0].count).toBe('2');
  });
});

describe('Collections, dashboard dues breakdown, and new message templates', () => {
  it('computes preset IST ranges and aggregates collections by mode and day', () => {
    expect(getPresetRange('today', '2026-12-21')).toEqual({
      from: '2026-12-21',
      to: '2026-12-21',
    });
    expect(getPresetRange('last_month', '2026-01-15')).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
    expect(getPresetRange('this_week', '2026-12-23')).toEqual({
      from: '2026-12-21', // Monday
      to: '2026-12-23',
    });

    const summary = summarizeCollections([
      { id: 1, membership_id: 1, person_id: 'a', member_code: 'GYM-0001', person_name: 'A', amount: 300, paid_on: '2026-12-20', mode: 'cash', note: null },
      { id: 2, membership_id: 2, person_id: 'b', member_code: 'GYM-0002', person_name: 'B', amount: 200, paid_on: '2026-12-20', mode: 'upi', note: null },
      { id: 3, membership_id: 3, person_id: 'c', member_code: 'GYM-0003', person_name: 'C', amount: 500, paid_on: '2026-12-21', mode: 'card', note: null },
    ]);
    expect(summary.total).toBe(1000);
    expect(summary.count).toBe(3);
    expect(summary.byMode.upi.total).toBe(200);
    expect(summary.byDay).toEqual([
      { date: '2026-12-20', total: 500, count: 2 },
      { date: '2026-12-21', total: 500, count: 1 },
    ]);
  });

  it('includes fee 500 / paid 300 = due 200 in dashboard totalDues breakdown', () => {
    const row: MemberSummary = {
      membership_id: 1,
      person_id: 'p1',
      member_code: 'GYM-0001',
      person_name: 'Suresh',
      mobile: '+919800000001',
      language: 'en',
      person_status: 'member',
      plan_id: 1,
      plan_name: 'Basic',
      start_date: '2026-12-01',
      end_date: '2027-01-01',
      total_fee: 500,
      paid: 300,
      due: 200,
      days_left: 11,
      is_overdue: false,
      overdue_days: 0,
      deactivated_at: null,
      deactivation_reason: null,
      mobile_verified: false,
      created_at: '2026-12-01T00:00:00Z',
    };
    const stats = computeDashboard([row], [{ status: 'member', trial_end: null }, { status: 'inactive', trial_end: null }], '2026-12-21');
    expect(stats.totalDues).toBe(200);
    expect(stats.activeDues).toBe(200);
    expect(stats.overdueDues).toBe(0);
    expect(stats.inactiveCount).toBe(1);
  });

  it('builds payment_received (partial & cleared) and membership_extended messages in EN & HI', () => {
    const partial = buildManualMessageText('payment_received', 'en', {
      name: 'Suresh',
      gymName: 'PowerFit',
      amount: 300,
      date: '2026-12-21',
      total: 500,
      paid: 300,
      due: 200,
    });
    expect(partial).toContain('₹300');
    expect(partial).toContain('₹200');
    expect(partial).toContain('PowerFit');

    const cleared = buildManualMessageText('payment_received', 'en', {
      name: 'Suresh',
      gymName: 'PowerFit',
      amount: 200,
      date: '2026-12-21',
      total: 500,
      paid: 500,
      due: 0,
    });
    expect(cleared).toContain('full fee is now cleared');

    const extendedHi = buildManualMessageText('membership_extended', 'hi', {
      name: 'सुरेश',
      gymName: 'पावरफिट',
      days: 10,
      newEndDate: '2027-01-11',
    });
    expect(extendedHi).toContain('10 दिन');
    expect(extendedHi).toContain('पावरफिट');

    const apiPay = buildWhatsAppTemplate('payment_received', 'en', {
      name: 'Suresh',
      gymName: 'PowerFit',
      amount: 300,
      date: '2026-12-21',
      total: 500,
      paid: 300,
      due: 200,
    });
    expect(apiPay.name).toBe('gym_payment_received_en');
    expect(apiPay.params).toHaveLength(7);

    const apiExt = buildWhatsAppTemplate('membership_extended', 'hi', {
      name: 'सुरेश',
      gymName: 'पावरफिट',
      days: 10,
      newEndDate: '2027-01-11',
    });
    expect(apiExt.name).toBe('gym_membership_extended_hi');
    expect(apiExt.params).toHaveLength(4);
  });
});

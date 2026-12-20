import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const MIGRATION_PATH = resolve(process.cwd(), 'supabase/migrations/0001_init.sql');

describe('0001_init.sql migration on Postgres (PGlite)', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    // Create Supabase-standard roles that the migration grants/revokes against.
    await db.exec(`
      do $$
      begin
        if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
        if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
      end $$;
    `);
    const sql = readFileSync(MIGRATION_PATH, 'utf8');
    await db.exec(sql);
  });

  afterAll(async () => {
    await db.close();
  });

  it('enables RLS on every table with zero public policies', async () => {
    const tables = await db.query<{ relname: string; relrowsecurity: boolean }>(`
      select c.relname, c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
      order by c.relname;
    `);
    expect(tables.rows.map((r) => r.relname)).toEqual([
      'admins',
      'memberships',
      'message_log',
      'payments',
      'people',
      'plans',
      'rate_limits',
    ]);
    for (const row of tables.rows) {
      expect(row.relrowsecurity).toBe(true);
    }

    const policies = await db.query(`select * from pg_policies where schemaname = 'public';`);
    expect(policies.rows).toHaveLength(0);
  });

  it('auto-generates GYM-0001 member codes and enforces Aadhaar/consent rules', async () => {
    const inserted = await db.query<{ id: string; member_code: string }>(`
      insert into public.people (name, mobile, dob, address, language, aadhaar_last4, consent)
      values ('Amit Sharma', '+919876543210', '1995-01-01', '12 MG Road, Pune', 'en', '1234', true)
      returning id, member_code;
    `);
    expect(inserted.rows[0].member_code).toBe('GYM-0001');

    // Full 12-digit Aadhaar rejected.
    await expect(
      db.query(`
        insert into public.people (name, mobile, aadhaar_last4, consent)
        values ('Bad Aadhaar', '+919876543211', '123456789012', true);
      `),
    ).rejects.toThrow();

    // Aadhaar last 4 without consent rejected.
    await expect(
      db.query(`
        insert into public.people (name, mobile, aadhaar_last4, consent)
        values ('No Consent', '+919876543212', '1234', false);
      `),
    ).rejects.toThrow();
  });

  it('runs make_member atomically and exposes accurate totals in member_summary', async () => {
    const plan = await db.query<{ id: number }>(`
      insert into public.plans (name, months, fee)
      values ('Monthly', 1, 1200)
      returning id;
    `);
    const person = await db.query<{ id: string }>(`
      select id from public.people where mobile = '+919876543210';
    `);

    const mem = await db.query<{ id: number; end_date: string }>(`
      select id, end_date::text
      from public.make_member($1::uuid, $2::bigint, date '2026-01-31', 1200, 500, 'upi');
    `, [person.rows[0].id, plan.rows[0].id]);

    expect(mem.rows[0].end_date).toBe('2026-02-28');

    const summary = await db.query<{
      person_status: string;
      total_fee: string;
      paid: string;
      due: string;
    }>(`
      select person_status, total_fee::text, paid::text, due::text
      from public.member_summary
      where membership_id = $1;
    `, [mem.rows[0].id]);

    expect(summary.rows[0]).toEqual({
      person_status: 'member',
      total_fee: '1200.00',
      paid: '500.00',
      due: '700.00',
    });
  });

  it('enforces uniqueness on message_log including null membership_id', async () => {
    const person = await db.query<{ id: string }>(`
      select id from public.people where mobile = '+919876543210';
    `);

    await db.query(
      `insert into public.message_log (person_id, membership_id, kind, status)
       values ($1::uuid, null, 'welcome', 'sent');`,
      [person.rows[0].id],
    );

    await expect(
      db.query(
        `insert into public.message_log (person_id, membership_id, kind, status)
         values ($1::uuid, null, 'welcome', 'sent');`,
        [person.rows[0].id],
      ),
    ).rejects.toThrow();
  });

  it('enforces fixed-window limits in consume_rate_limit', async () => {
    const r1 = await db.query<{ ok: boolean }>(
      `select public.consume_rate_limit('test:bucket', 2, 60) as ok;`,
    );
    const r2 = await db.query<{ ok: boolean }>(
      `select public.consume_rate_limit('test:bucket', 2, 60) as ok;`,
    );
    const r3 = await db.query<{ ok: boolean }>(
      `select public.consume_rate_limit('test:bucket', 2, 60) as ok;`,
    );
    expect([r1.rows[0].ok, r2.rows[0].ok, r3.rows[0].ok]).toEqual([true, true, false]);
  });
});

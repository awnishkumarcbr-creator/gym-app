import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { validatePersonEdit } from '@/lib/validation';

const SQL_1 = resolve(process.cwd(), 'supabase/migrations/0001_init.sql');
const SQL_2 = resolve(process.cwd(), 'supabase/migrations/0002_upgrade.sql');
const SQL_3 = resolve(process.cwd(), 'supabase/migrations/0003_settings_extensions_collections.sql');
const SQL_4 = resolve(process.cwd(), 'supabase/migrations/0004_logo_password_terms.sql');
const SQL_5 = resolve(process.cwd(), 'supabase/migrations/0005_admin_users_and_resets.sql');
const SQL_6 = resolve(process.cwd(), 'supabase/migrations/0006_edit_person_audit.sql');

describe('0006_edit_person_audit.sql on Postgres (PGlite)', () => {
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
    for (const file of [SQL_1, SQL_2, SQL_3, SQL_4, SQL_5]) {
      await db.exec(readFileSync(file, 'utf8'));
    }
    const sql6 = readFileSync(SQL_6, 'utf8');
    // Execute twice to prove idempotency.
    await db.exec(sql6);
    await db.exec(sql6);
  });

  afterAll(async () => {
    await db.close();
  });

  it('enables RLS on person_changes with zero public policies', async () => {
    const rls = await db.query<{ relrowsecurity: boolean }>(`
      select c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'person_changes';
    `);
    expect(rls.rows[0]?.relrowsecurity).toBe(true);
    const policies = await db.query(`select * from pg_policies where tablename = 'person_changes';`);
    expect(policies.rows).toHaveLength(0);
  });

  it('updates fields atomically, logs audit rows, resets mobile_verified, and blocks stale edits', async () => {
    const created = await db.query<{ id: string; updated_at: string }>(
      `insert into public.people (name, mobile, dob, address, language, consent, mobile_verified)
       values ('Amit Sharma', '+919876500111', '1995-05-10', '12 MG Road, Pune', 'en', true, true)
       returning id, updated_at::text;`,
    );
    const personId = created.rows[0].id;
    const oldUpdatedAt = created.rows[0].updated_at;

    // Update name, mobile, and internal_note.
    const updated = await db.query<{
      name: string;
      mobile: string;
      mobile_verified: boolean;
      internal_note: string;
      updated_at: string;
    }>(
      `select name, mobile, mobile_verified, internal_note, updated_at::text
       from public.update_person_with_audit(
         $1::uuid, $2::timestamptz, 'Amit K Sharma', '+919876500222',
         date '1995-05-10', '12 MG Road, Pune', 'en', null, 'Prefers morning slot', 'owner@gym.in'
       );`,
      [personId, oldUpdatedAt],
    );

    expect(updated.rows[0]).toMatchObject({
      name: 'Amit K Sharma',
      mobile: '+919876500222',
      mobile_verified: false, // reset because mobile changed!
      internal_note: 'Prefers morning slot',
    });

    const changes = await db.query<{ field: string; changed_by: string }>(
      `select field, changed_by from public.person_changes where person_id = $1::uuid order by field;`,
      [personId],
    );
    expect(changes.rows).toEqual([
      { field: 'internal_note', changed_by: 'owner@gym.in' },
      { field: 'mobile', changed_by: 'owner@gym.in' },
      { field: 'mobile_verified', changed_by: 'owner@gym.in' },
      { field: 'name', changed_by: 'owner@gym.in' },
    ]);

    // Stale edit using oldUpdatedAt must fail with concurrent_modification (40001).
    await expect(
      db.query(
        `select * from public.update_person_with_audit(
           $1::uuid, $2::timestamptz, 'Stale Name', '+919876500222',
           date '1995-05-10', '12 MG Road, Pune', 'en', null, null, 'other@gym.in'
         );`,
        [personId, oldUpdatedAt],
      ),
    ).rejects.toThrow(/concurrent_modification/);
  });
});

describe('validatePersonEdit', () => {
  it('normalizes valid Indian mobile and accepts optional fields', () => {
    const res = validatePersonEdit(
      {
        name: '  Rohan   Verma ',
        mobile: '98765 43210',
        dob: '1994-03-15',
        address: '45 Civil Lines',
        language: 'hi',
        aadhaar_last4: '4321',
        internal_note: 'Good attendance',
        updated_at: '2026-12-21T10:00:00.000Z',
      },
      { today: '2026-12-21' },
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.name).toBe('Rohan Verma');
      expect(res.data.mobile).toBe('+919876543210');
      expect(res.data.aadhaar_last4).toBe('4321');
    }
  });

  it('rejects invalid mobile, future dob, full 12-digit Aadhaar, and long notes', () => {
    const res = validatePersonEdit(
      {
        name: '',
        mobile: '12345',
        dob: '2026-12-22',
        address: 'ab',
        language: 'en',
        aadhaar_last4: '123456789012',
        internal_note: 'x'.repeat(501),
      },
      { today: '2026-12-21' },
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors).toEqual({
        name: 'name_required',
        mobile: 'mobile_invalid',
        dob: 'dob_future',
        address: 'address_length',
        aadhaar_last4: 'aadhaar_invalid',
        internal_note: 'note_too_long',
      });
    }
  });
});

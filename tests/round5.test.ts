import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  generateResetToken,
  generateTempPassword,
  hashResetToken,
} from '@/lib/password-reset';

const SQL_1 = resolve(process.cwd(), 'supabase/migrations/0001_init.sql');
const SQL_2 = resolve(process.cwd(), 'supabase/migrations/0002_upgrade.sql');
const SQL_3 = resolve(process.cwd(), 'supabase/migrations/0003_settings_extensions_collections.sql');
const SQL_4 = resolve(process.cwd(), 'supabase/migrations/0004_logo_password_terms.sql');
const SQL_5 = resolve(process.cwd(), 'supabase/migrations/0005_admin_users_and_resets.sql');

describe('0005_admin_users_and_resets.sql on Postgres (PGlite)', () => {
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
    await db.exec(readFileSync(SQL_3, 'utf8'));
    await db.exec(readFileSync(SQL_4, 'utf8'));
    // Seed an existing admin before running 0005 to confirm auto-promotion to super_admin.
    await db.query(
      `insert into public.admins (email, password_hash) values ('owner@gym.in', 'hash1');`,
    );
    const sql5 = readFileSync(SQL_5, 'utf8');
    // Run twice to prove idempotency.
    await db.exec(sql5);
    await db.exec(sql5);
  });

  afterAll(async () => {
    await db.close();
  });

  it('promotes existing admin to super_admin and defaults new admins to admin', async () => {
    const owner = await db.query<{
      role: string;
      is_active: boolean;
      must_change_password: boolean;
    }>(`select role, is_active, must_change_password from public.admins where email = 'owner@gym.in';`);
    expect(owner.rows[0]).toEqual({
      role: 'super_admin',
      is_active: true,
      must_change_password: false,
    });

    const staff = await db.query<{ role: string; is_active: boolean }>(
      `insert into public.admins (email, password_hash)
       values ('staff@gym.in', 'hash2')
       returning role, is_active;`,
    );
    expect(staff.rows[0]).toEqual({ role: 'admin', is_active: true });

    // Invalid role rejected.
    await expect(
      db.query(
        `insert into public.admins (email, password_hash, role) values ('bad@gym.in', 'h', 'god');`,
      ),
    ).rejects.toThrow();
  });

  it('creates admin_password_resets with RLS on, zero public policies, and unique token_hash', async () => {
    const rls = await db.query<{ relrowsecurity: boolean }>(`
      select c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'admin_password_resets';
    `);
    expect(rls.rows[0]?.relrowsecurity).toBe(true);

    const policies = await db.query(
      `select * from pg_policies where tablename = 'admin_password_resets';`,
    );
    expect(policies.rows).toHaveLength(0);

    const admin = await db.query<{ id: number }>(
      `select id from public.admins where email = 'owner@gym.in';`,
    );
    await db.query(
      `insert into public.admin_password_resets (admin_id, token_hash, expires_at)
       values ($1, 'hash-abc', now() + interval '30 minutes');`,
      [admin.rows[0].id],
    );
    await expect(
      db.query(
        `insert into public.admin_password_resets (admin_id, token_hash, expires_at)
         values ($1, 'hash-abc', now() + interval '30 minutes');`,
        [admin.rows[0].id],
      ),
    ).rejects.toThrow();
  });
});

describe('Password reset crypto helpers', () => {
  it('generates high-entropy tokens and deterministic SHA-256 hashes', () => {
    const t1 = generateResetToken();
    const t2 = generateResetToken();
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(t1).not.toBe(t2);
    expect(hashResetToken(t1)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashResetToken(t1)).toBe(hashResetToken(t1));
    expect(hashResetToken(t1)).not.toBe(hashResetToken(t2));
  });

  it('generates strong temporary passwords of requested length', () => {
    const pw = generateTempPassword(14);
    expect(pw.length).toBe(14);
    expect(pw).not.toBe(generateTempPassword(14));
  });
});

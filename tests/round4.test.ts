import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MAX_LOGO_BYTES, parseLogoDataUrl, validateLogoBuffer } from '@/lib/logo';
import { signSessionToken, verifySessionToken } from '@/lib/session-token';
import { parseTermsBlocks } from '@/lib/terms';

const SQL_1 = resolve(process.cwd(), 'supabase/migrations/0001_init.sql');
const SQL_2 = resolve(process.cwd(), 'supabase/migrations/0002_upgrade.sql');
const SQL_3 = resolve(process.cwd(), 'supabase/migrations/0003_settings_extensions_collections.sql');
const SQL_4 = resolve(process.cwd(), 'supabase/migrations/0004_logo_password_terms.sql');

describe('0004_logo_password_terms.sql on Postgres (PGlite)', () => {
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
    const sql4 = readFileSync(SQL_4, 'utf8');
    // Execute twice to prove idempotency.
    await db.exec(sql4);
    await db.exec(sql4);
  });

  afterAll(async () => {
    await db.close();
  });

  it('adds logo_data, terms columns, terms_version, session_version, and consent audit columns', async () => {
    const settings = await db.query<{ terms_version: number; logo_data: string | null }>(
      `select terms_version, logo_data from public.gym_settings where id = 1;`,
    );
    expect(settings.rows[0]).toEqual({ terms_version: 1, logo_data: null });

    const admin = await db.query<{ session_version: number; password_changed_at: string | null }>(
      `insert into public.admins (email, password_hash)
       values ('owner@example.com', 'hash')
       returning session_version, password_changed_at;`,
    );
    expect(admin.rows[0]).toEqual({ session_version: 1, password_changed_at: null });

    const person = await db.query<{ consent_at: string | null; terms_version: number | null }>(
      `insert into public.people (name, mobile, consent, consent_at, terms_version)
       values ('Test User', '+919876599999', true, now(), 2)
       returning consent_at, terms_version;`,
    );
    expect(person.rows[0].consent_at).not.toBeNull();
    expect(person.rows[0].terms_version).toBe(2);
  });
});

describe('Logo validation helpers', () => {
  it('accepts valid PNG, JPEG, and safe SVG buffers and parses data URLs back', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
    const resPng = validateLogoBuffer(png, 'image/png');
    expect(resPng.ok).toBe(true);
    if (resPng.ok) {
      expect(resPng.mimeType).toBe('image/png');
      const parsed = parseLogoDataUrl(resPng.dataUrl);
      expect(parsed?.mimeType).toBe('image/png');
      expect(parsed?.bytes.equals(png)).toBe(true);
    }

    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const resJpg = validateLogoBuffer(jpg, 'image/jpeg');
    expect(resJpg.ok && resJpg.mimeType).toBe('image/jpeg');

    const safeSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><circle r="10"/></svg>');
    const resSvg = validateLogoBuffer(safeSvg, 'image/svg+xml');
    expect(resSvg.ok && resSvg.mimeType).toBe('image/svg+xml');
  });

  it('rejects oversized files, invalid types, and unsafe SVGs', () => {
    expect(validateLogoBuffer(Buffer.alloc(MAX_LOGO_BYTES + 1, 1), 'image/png')).toEqual({
      ok: false,
      error: 'logo_too_large',
    });
    expect(validateLogoBuffer(Buffer.from('not an image'), 'text/plain')).toEqual({
      ok: false,
      error: 'logo_invalid_type',
    });
    expect(
      validateLogoBuffer(
        Buffer.from('<svg><script>alert(1)</script></svg>'),
        'image/svg+xml',
      ),
    ).toEqual({
      ok: false,
      error: 'logo_unsafe_svg',
    });
    expect(
      validateLogoBuffer(
        Buffer.from('<svg onload="alert(1)"></svg>'),
        'image/svg+xml',
      ),
    ).toEqual({
      ok: false,
      error: 'logo_unsafe_svg',
    });
  });
});

describe('Session version & terms parser', () => {
  it('embeds and returns session_version in signed tokens', () => {
    const secret = 'test-secret-that-is-at-least-32-characters-long!!';
    const token = signSessionToken({ id: 1, email: 'a@b.com', session_version: 3 }, secret);
    const verified = verifySessionToken(token, secret);
    expect(verified?.sv).toBe(3);
  });

  it('parses paragraphs and bullet lists safely', () => {
    const blocks = parseTermsBlocks('Intro line.\n\nHeading:\n- Item one\n- Item two\n\nFooter note.');
    expect(blocks).toEqual([
      { type: 'paragraph', text: 'Intro line.' },
      { type: 'paragraph', text: 'Heading:' },
      { type: 'list', items: ['Item one', 'Item two'] },
      { type: 'paragraph', text: 'Footer note.' },
    ]);
  });
});

import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getGymSettings, toClientSettings } from '@/lib/settings';
import { validateGymSettings } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const settings = await getGymSettings();
  return NextResponse.json({ settings: toClientSettings(settings) });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = validateGymSettings(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: 'validation_failed', errors: parsed.errors }, { status: 400 });
  }

  const current = await getGymSettings();
  const rawTermsEn = typeof body.terms_en === 'string' ? body.terms_en.trim().slice(0, 10000) : undefined;
  const rawTermsHi = typeof body.terms_hi === 'string' ? body.terms_hi.trim().slice(0, 10000) : undefined;

  const termsChanged =
    (rawTermsEn !== undefined && rawTermsEn !== (current.terms_en ?? '').trim()) ||
    (rawTermsHi !== undefined && rawTermsHi !== (current.terms_hi ?? '').trim());

  const nextTermsVersion = termsChanged ? current.terms_version + 1 : current.terms_version;

  const payload: Record<string, unknown> = {
    gym_name: parsed.data.gym_name,
    gym_name_hi: parsed.data.gym_name_hi,
    owner_phone: parsed.data.owner_phone,
    address: parsed.data.address,
    receipt_footer: parsed.data.receipt_footer,
    updated_at: new Date().toISOString(),
  };

  if (rawTermsEn !== undefined) payload.terms_en = rawTermsEn || null;
  if (rawTermsHi !== undefined) payload.terms_hi = rawTermsHi || null;
  if (termsChanged) payload.terms_version = nextTermsVersion;

  const db = getDb();
  const { error } = await db
    .from('gym_settings')
    .upsert({ id: 1, ...payload }, { onConflict: 'id' });

  if (error) {
    console.error('[PATCH /api/admin/settings]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const updated = await getGymSettings();
  return NextResponse.json({
    ok: true,
    settings: toClientSettings(updated),
    terms_version: updated.terms_version,
  });
}

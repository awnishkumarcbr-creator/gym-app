import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { MAX_LOGO_BYTES, validateLogoBuffer } from '@/lib/logo';

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'invalid_form' }, { status: 400 });
  }

  const file = formData.get('logo');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'logo_missing' }, { status: 400 });
  }
  if (file.size > MAX_LOGO_BYTES) {
    return NextResponse.json({ error: 'logo_too_large' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateLogoBuffer(buffer, file.type);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const updatedAt = new Date().toISOString();
  const db = getDb();
  const { error } = await db
    .from('gym_settings')
    .update({
      logo_data: validation.dataUrl,
      logo_url: null,
      updated_at: updatedAt,
    })
    .eq('id', 1);

  if (error) {
    console.error('[POST /api/admin/settings/logo]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    logo_url: `/api/logo?v=${encodeURIComponent(updatedAt)}`,
  });
}

export async function DELETE() {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const db = getDb();
  const { error } = await db
    .from('gym_settings')
    .update({
      logo_data: null,
      logo_url: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);

  if (error) {
    console.error('[DELETE /api/admin/settings/logo]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

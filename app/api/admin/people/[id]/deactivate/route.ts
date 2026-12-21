import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { mapPerson } from '@/lib/queries';
import { isUuid } from '@/lib/validation';

/**
 * Soft-delete a person by setting status = 'inactive'.
 * Hard deletes are intentionally never used anywhere in the app.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: 'person_invalid' }, { status: 400 });
  }

  let body: { reason?: unknown } = {};
  try {
    body = (await request.json()) as { reason?: unknown };
  } catch {
    // Reason is optional; empty body is fine.
  }

  const rawReason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const reason = rawReason ? rawReason.slice(0, 300) : null;

  const db = getDb();
  const { data: existing, error: fetchErr } = await db
    .from('people')
    .select('id, status')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) {
    console.error('[POST /api/admin/people/[id]/deactivate fetch]', fetchErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const { data, error } = await db
    .from('people')
    .update({
      status: 'inactive',
      deactivated_at: new Date().toISOString(),
      deactivation_reason: reason,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    console.error('[POST /api/admin/people/[id]/deactivate update]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, person: mapPerson(data as Record<string, unknown>) });
}

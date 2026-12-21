import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { mapPerson } from '@/lib/queries';
import { isUuid } from '@/lib/validation';

/**
 * Reactivate a previously deactivated person.
 * Sets status back to 'member' if they have any membership row, otherwise 'inquiry'.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: 'person_invalid' }, { status: 400 });
  }

  const db = getDb();
  const { data: existing, error: fetchErr } = await db
    .from('people')
    .select('id, status')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) {
    console.error('[POST /api/admin/people/[id]/reactivate fetch]', fetchErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const { data: membershipRow, error: memErr } = await db
    .from('memberships')
    .select('id')
    .eq('person_id', id)
    .limit(1)
    .maybeSingle();

  if (memErr) {
    console.error('[POST /api/admin/people/[id]/reactivate mem check]', memErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const nextStatus = membershipRow ? 'member' : 'inquiry';
  const { data, error } = await db
    .from('people')
    .update({
      status: nextStatus,
      deactivated_at: null,
      deactivation_reason: null,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    console.error('[POST /api/admin/people/[id]/reactivate update]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, person: mapPerson(data as Record<string, unknown>) });
}

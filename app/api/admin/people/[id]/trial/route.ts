import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { addDays, todayIST } from '@/lib/date';
import { mapPerson } from '@/lib/queries';
import { isUuid } from '@/lib/validation';

/**
 * Start a 2-day trial: trial_start = today (IST), trial_end = today + 2 days (IST).
 * Example: starting on 20 Dec sets trial_end = 22 Dec.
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

  const trialStart = todayIST();
  const trialEnd = addDays(trialStart, 2);

  const db = getDb();
  const { data: existing, error: fetchErr } = await db
    .from('people')
    .select('id, status')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) {
    console.error('[POST /api/admin/people/[id]/trial fetch]', fetchErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  if (existing.status === 'member') {
    return NextResponse.json({ error: 'already_member' }, { status: 409 });
  }
  if (existing.status === 'inactive') {
    return NextResponse.json({ error: 'person_inactive' }, { status: 409 });
  }

  const { data, error } = await db
    .from('people')
    .update({
      status: 'trial',
      trial_start: trialStart,
      trial_end: trialEnd,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    console.error('[POST /api/admin/people/[id]/trial update]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, person: mapPerson(data as Record<string, unknown>) });
}

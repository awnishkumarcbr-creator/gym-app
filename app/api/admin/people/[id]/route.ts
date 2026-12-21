import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb, isUniqueViolation } from '@/lib/db';
import { todayIST } from '@/lib/date';
import { mapPerson } from '@/lib/queries';
import { isUuid, validatePersonEdit } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Fetch a single fresh person record before opening the Edit dialog. */
export async function GET(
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
  const { data, error } = await db
    .from('people')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('[GET /api/admin/people/[id]]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  return NextResponse.json({ person: mapPerson(data as Record<string, unknown>) });
}

/**
 * Edit person profile details atomically with optimistic locking (`updated_at`)
 * and field-level audit logging (`person_changes`).
 * Never changes member_code, created_at, or status.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: 'person_invalid' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = validatePersonEdit(body, { today: todayIST() });
  if (!parsed.ok) {
    return NextResponse.json(
      { error: 'validation_failed', errors: parsed.errors },
      { status: 400 },
    );
  }

  const db = getDb();

  // Check mobile uniqueness against OTHER people so we can return member_code, name & status.
  const { data: conflict, error: conflictErr } = await db
    .from('people')
    .select('id, member_code, name, status')
    .eq('mobile', parsed.data.mobile)
    .neq('id', id)
    .maybeSingle();

  if (conflictErr) {
    console.error('[PATCH /api/admin/people/[id] conflict check]', conflictErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (conflict) {
    return NextResponse.json(
      {
        error: 'duplicate_mobile',
        conflict: {
          id: String(conflict.id),
          member_code: String(conflict.member_code),
          name: String(conflict.name),
          status: String(conflict.status),
        },
      },
      { status: 409 },
    );
  }

  // Remember previous mobile so we can inform the UI when verification resets.
  const { data: beforeRow } = await db
    .from('people')
    .select('mobile, mobile_verified')
    .eq('id', id)
    .maybeSingle();

  const { data, error } = await db.rpc('update_person_with_audit', {
    p_person_id: id,
    p_expected_updated_at: parsed.data.expected_updated_at,
    p_name: parsed.data.name,
    p_mobile: parsed.data.mobile,
    p_dob: parsed.data.dob,
    p_address: parsed.data.address,
    p_language: parsed.data.language,
    p_aadhaar_last4: parsed.data.aadhaar_last4,
    p_internal_note: parsed.data.internal_note,
    p_changed_by: auth.session.email,
  });

  if (error) {
    if (error.code === '40001' || error.message.includes('concurrent_modification')) {
      return NextResponse.json({ error: 'concurrent_modification' }, { status: 409 });
    }
    if (error.code === 'P0002' || error.message.includes('person_not_found')) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: 'duplicate_mobile' }, { status: 409 });
    }
    console.error('[PATCH /api/admin/people/[id] rpc]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  const person = mapPerson(row as Record<string, unknown>);
  const mobileChanged = Boolean(beforeRow && beforeRow.mobile !== parsed.data.mobile);

  return NextResponse.json({
    ok: true,
    person,
    mobile_changed: mobileChanged,
  });
}

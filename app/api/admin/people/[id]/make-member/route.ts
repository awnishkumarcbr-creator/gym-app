import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { mapMembership } from '@/lib/queries';
import { isUuid, validateMembershipInput } from '@/lib/validation';

/**
 * Calls the atomic `make_member()` Postgres function:
 * creates membership (end_date = start_date + plan.months),
 * records first payment (if > 0), and sets people.status = 'member'.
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = validateMembershipInput({ ...body, person_id: id });
  if (!parsed.ok) {
    return NextResponse.json({ error: 'validation_failed', errors: parsed.errors }, { status: 400 });
  }

  const db = getDb();
  const { data, error } = await db.rpc('make_member', {
    person_id: parsed.data.person_id,
    plan_id: parsed.data.plan_id,
    start_date: parsed.data.start_date,
    total_fee: parsed.data.total_fee,
    first_payment: parsed.data.first_payment,
    mode: parsed.data.mode,
  });

  if (error) {
    if (error.message.includes('not_found')) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    if (error.code === '22023') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('[POST /api/admin/people/[id]/make-member]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  return NextResponse.json(
    { ok: true, membership: mapMembership(row as Record<string, unknown>) },
    { status: 201 },
  );
}

import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb, isUniqueViolation } from '@/lib/db';
import { mapPlan } from '@/lib/queries';
import { parsePositiveInt, validatePlan } from '@/lib/validation';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const planId = parsePositiveInt(id);
  if (planId === null) {
    return NextResponse.json({ error: 'plan_invalid' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = validatePlan(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: 'validation_failed', errors: parsed.errors }, { status: 400 });
  }

  const db = getDb();
  const { data, error } = await db
    .from('plans')
    .update(parsed.data)
    .eq('id', planId)
    .select('id, name, months, fee, created_at')
    .maybeSingle();

  if (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: 'duplicate_name' }, { status: 409 });
    }
    console.error('[PATCH /api/admin/plans/[id]]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, plan: mapPlan(data as Record<string, unknown>) });
}

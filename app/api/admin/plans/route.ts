import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb, isUniqueViolation } from '@/lib/db';
import { listPlans, mapPlan } from '@/lib/queries';
import { validatePlan } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  try {
    const plans = await listPlans();
    return NextResponse.json({ plans });
  } catch (err) {
    console.error('[GET /api/admin/plans]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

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
    .insert(parsed.data)
    .select('id, name, months, fee, created_at')
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: 'duplicate_name' }, { status: 409 });
    }
    console.error('[POST /api/admin/plans]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, plan: mapPlan(data as Record<string, unknown>) },
    { status: 201 },
  );
}

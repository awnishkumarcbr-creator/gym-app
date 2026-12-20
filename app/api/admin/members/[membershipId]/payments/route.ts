import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { todayIST } from '@/lib/date';
import { mapPayment } from '@/lib/queries';
import { validatePaymentInput } from '@/lib/validation';

export async function POST(
  request: Request,
  context: { params: Promise<{ membershipId: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { membershipId } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = validatePaymentInput(
    {
      ...body,
      membership_id: membershipId,
      paid_on: body.paid_on || todayIST(),
    },
    { today: todayIST() },
  );
  if (!parsed.ok) {
    return NextResponse.json({ error: 'validation_failed', errors: parsed.errors }, { status: 400 });
  }

  const db = getDb();
  const { data: membership, error: memErr } = await db
    .from('memberships')
    .select('id')
    .eq('id', parsed.data.membership_id)
    .maybeSingle();

  if (memErr) {
    console.error('[POST /api/admin/members/[membershipId]/payments lookup]', memErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!membership) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const { data, error } = await db
    .from('payments')
    .insert({
      membership_id: parsed.data.membership_id,
      amount: parsed.data.amount,
      paid_on: parsed.data.paid_on,
      mode: parsed.data.mode,
    })
    .select('*')
    .single();

  if (error) {
    console.error('[POST /api/admin/members/[membershipId]/payments insert]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, payment: mapPayment(data as Record<string, unknown>) },
    { status: 201 },
  );
}

import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { mapPayment } from '@/lib/queries';
import { parsePositiveInt } from '@/lib/validation';

/**
 * Soft-void a payment (never hard delete).
 * Voided payments remain visible in history but are excluded from dues and collections.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ paymentId: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { paymentId } = await context.params;
  const id = parsePositiveInt(paymentId);
  if (id === null) {
    return NextResponse.json({ error: 'payment_invalid' }, { status: 400 });
  }

  let body: { reason?: unknown } = {};
  try {
    body = (await request.json()) as { reason?: unknown };
  } catch {
    // Allow empty body.
  }
  const rawReason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const reason = rawReason ? rawReason.slice(0, 300) : null;

  const db = getDb();
  const { data: existing, error: fetchErr } = await db
    .from('payments')
    .select('id, is_voided')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) {
    console.error('[POST void payment fetch]', fetchErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  if (existing.is_voided) {
    return NextResponse.json({ error: 'already_voided' }, { status: 409 });
  }

  const { data, error } = await db
    .from('payments')
    .update({
      is_voided: true,
      voided_at: new Date().toISOString(),
      void_reason: reason,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    console.error('[POST void payment update]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, payment: mapPayment(data as Record<string, unknown>) });
}

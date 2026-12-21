import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { roundMoney, todayIST } from '@/lib/date';
import { mapPayment } from '@/lib/queries';
import { sendTransactionalApiMessage } from '@/lib/reminders';
import { getGymSettings, resolveGymName } from '@/lib/settings';
import { validatePaymentInput } from '@/lib/validation';
import { buildManualMessageText, buildWhatsAppLink } from '@/lib/whatsapp/manual';
import type { Lang } from '@/lib/types';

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
  const { data: summary, error: sumErr } = await db
    .from('member_summary')
    .select('membership_id, person_id, person_name, mobile, language, total_fee, paid, due')
    .eq('membership_id', parsed.data.membership_id)
    .maybeSingle();

  if (sumErr) {
    console.error('[POST payments lookup]', sumErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!summary) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const currentDue = Number(summary.due);
  if (currentDue > 0 && parsed.data.amount > currentDue + 0.004) {
    return NextResponse.json(
      { error: 'validation_failed', errors: { amount: 'amount_exceeds_due' } },
      { status: 400 },
    );
  }
  if (currentDue <= 0.004) {
    return NextResponse.json(
      { error: 'validation_failed', errors: { amount: 'no_due_remaining' } },
      { status: 400 },
    );
  }

  const { data, error } = await db
    .from('payments')
    .insert({
      membership_id: parsed.data.membership_id,
      amount: parsed.data.amount,
      paid_on: parsed.data.paid_on,
      mode: parsed.data.mode,
      note: parsed.data.note,
    })
    .select('*')
    .single();

  if (error) {
    console.error('[POST payments insert]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const payment = mapPayment(data as Record<string, unknown>);
  const totalFee = Number(summary.total_fee);
  const newPaid = roundMoney(Number(summary.paid) + payment.amount);
  const newDue = roundMoney(Math.max(0, totalFee - newPaid));
  const lang = (summary.language === 'hi' ? 'hi' : 'en') as Lang;

  const settings = await getGymSettings();
  const gymName = resolveGymName(settings, lang);
  const message = buildManualMessageText('payment_received', lang, {
    name: String(summary.person_name),
    gymName,
    amount: payment.amount,
    date: payment.paid_on,
    total: totalFee,
    paid: newPaid,
    due: newDue,
    receiptFooter: settings.receipt_footer,
  });
  const waLink = buildWhatsAppLink(String(summary.mobile), message);

  try {
    await sendTransactionalApiMessage({
      kind: 'payment_received',
      personId: String(summary.person_id),
      membershipId: payment.membership_id,
      mobile: String(summary.mobile),
      language: lang,
      context: {
        name: String(summary.person_name),
        amount: payment.amount,
        date: payment.paid_on,
        total: totalFee,
        paid: newPaid,
        due: newDue,
      },
    });
  } catch (err) {
    console.error('[payment_received WhatsApp API]', err);
  }

  return NextResponse.json(
    {
      ok: true,
      payment,
      person_id: String(summary.person_id),
      total_fee: totalFee,
      paid: newPaid,
      due: newDue,
      message,
      wa_link: waLink,
    },
    { status: 201 },
  );
}

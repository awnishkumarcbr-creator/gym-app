import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { mapExtension } from '@/lib/queries';
import { sendTransactionalApiMessage } from '@/lib/reminders';
import { getGymSettings, resolveGymName } from '@/lib/settings';
import { parsePositiveInt, validateExtensionInput } from '@/lib/validation';
import { buildManualMessageText, buildWhatsAppLink } from '@/lib/whatsapp/manual';
import type { Lang } from '@/lib/types';

/**
 * Extend a membership atomically via `extend_membership()` SQL function.
 * Returns the formatted WhatsApp confirmation message + click-to-chat link,
 * and sends it automatically in WHATSAPP_MODE="api" (respecting DRY_RUN).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ membershipId: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { membershipId } = await context.params;
  const id = parsePositiveInt(membershipId);
  if (id === null) {
    return NextResponse.json({ error: 'membership_invalid' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = validateExtensionInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: 'validation_failed', errors: parsed.errors }, { status: 400 });
  }

  const db = getDb();
  const { data, error } = await db.rpc('extend_membership', {
    p_membership_id: id,
    p_days: parsed.data.days,
    p_reason: parsed.data.reason,
  });

  if (error) {
    if (error.message.includes('not_found')) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
    if (error.code === '22023') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('[POST /api/admin/members/[membershipId]/extend]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const extRow = Array.isArray(data) ? data[0] : data;
  const extension = mapExtension(extRow as Record<string, unknown>);

  // Fetch person & settings to prepare WhatsApp confirmation message.
  const [{ data: summary }, settings] = await Promise.all([
    db
      .from('member_summary')
      .select('person_id, person_name, mobile, language, plan_name')
      .eq('membership_id', id)
      .maybeSingle(),
    getGymSettings(),
  ]);

  let waLink = '';
  let message = '';
  if (summary) {
    const lang = (summary.language === 'hi' ? 'hi' : 'en') as Lang;
    const gymName = resolveGymName(settings, lang);
    message = buildManualMessageText('membership_extended', lang, {
      name: String(summary.person_name),
      gymName,
      days: extension.days,
      newEndDate: extension.new_end_date,
    });
    waLink = buildWhatsAppLink(String(summary.mobile), message);

    try {
      await sendTransactionalApiMessage({
        kind: 'membership_extended',
        personId: String(summary.person_id),
        membershipId: id,
        mobile: String(summary.mobile),
        language: lang,
        context: {
          name: String(summary.person_name),
          days: extension.days,
          newEndDate: extension.new_end_date,
        },
      });
    } catch (err) {
      console.error('[extend WhatsApp API]', err);
    }
  }

  return NextResponse.json(
    {
      ok: true,
      extension,
      message,
      wa_link: waLink,
      person_id: extension.person_id,
      membership_id: extension.membership_id,
    },
    { status: 201 },
  );
}

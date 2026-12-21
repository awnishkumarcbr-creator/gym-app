import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { isUuid, parsePositiveInt } from '@/lib/validation';
import type { MessageKind } from '@/lib/types';

const ALLOWED_KINDS = new Set<MessageKind>([
  'welcome',
  'trial_followup',
  'expiry_5',
  'expiry_2',
  'expiry_1',
  'due_reminder',
  'overdue',
  'payment_received',
  'membership_extended',
]);

/**
 * Record a manual click-to-chat action in message_log with status = 'manual_opened'.
 * Note: this means the WhatsApp chat link was opened, NOT that a message was confirmed sent.
 */
export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  let body: { person_id?: unknown; membership_id?: unknown; kind?: unknown };
  try {
    body = (await request.json()) as {
      person_id?: unknown;
      membership_id?: unknown;
      kind?: unknown;
    };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (!isUuid(body.person_id)) {
    return NextResponse.json({ error: 'person_invalid' }, { status: 400 });
  }

  const kind = String(body.kind || '') as MessageKind;
  if (!ALLOWED_KINDS.has(kind)) {
    return NextResponse.json({ error: 'kind_invalid' }, { status: 400 });
  }

  let membershipId: number | null = null;
  if (body.membership_id !== null && body.membership_id !== undefined && body.membership_id !== '') {
    membershipId = parsePositiveInt(body.membership_id);
    if (membershipId === null) {
      return NextResponse.json({ error: 'membership_invalid' }, { status: 400 });
    }
  }

  const db = getDb();
  const { error } = await db.from('message_log').insert({
    person_id: body.person_id,
    membership_id: membershipId,
    kind,
    status: 'manual_opened',
  });

  if (error) {
    console.error('[POST /api/admin/whatsapp/log]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status: 'manual_opened' }, { status: 201 });
}

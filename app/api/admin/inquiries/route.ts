import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { getDb, isUniqueViolation } from '@/lib/db';
import { todayIST } from '@/lib/date';
import { mapPerson } from '@/lib/queries';
import { sendWelcomeMessage } from '@/lib/reminders';
import { getGymSettings } from '@/lib/settings';
import { validateInquiry } from '@/lib/validation';

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (body.consent !== true) {
    return NextResponse.json(
      {
        error: 'consent_required',
        message: 'Confirm that the member agreed to the terms in person.',
        errors: { consent: 'consent_required' },
      },
      { status: 400 },
    );
  }

  const parsed = validateInquiry(body, { today: todayIST() });
  if (!parsed.ok) {
    return NextResponse.json({ error: 'validation_failed', errors: parsed.errors }, { status: 400 });
  }

  const db = getDb();
  const { data: existing } = await db
    .from('people')
    .select('id, name, status')
    .eq('mobile', parsed.data.mobile)
    .maybeSingle();

  if (existing) {
    if (existing.status === 'inactive') {
      return NextResponse.json(
        {
          error: 'duplicate_inactive',
          person_id: String(existing.id),
          name: String(existing.name),
          status: 'inactive',
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'duplicate_mobile' }, { status: 409 });
  }

  const settings = await getGymSettings();
  const { data, error } = await db
    .from('people')
    .insert({
      name: parsed.data.name,
      mobile: parsed.data.mobile,
      dob: parsed.data.dob,
      address: parsed.data.address,
      language: parsed.data.language,
      aadhaar_last4: parsed.data.aadhaar_last4,
      consent: true,
      consent_at: new Date().toISOString(),
      terms_version: settings.terms_version,
      status: 'inquiry',
    })
    .select('*')
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: 'duplicate_mobile' }, { status: 409 });
    }
    console.error('[POST /api/admin/inquiries]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const person = mapPerson(data as Record<string, unknown>);

  try {
    await sendWelcomeMessage(person);
  } catch (err) {
    console.error('[POST /api/admin/inquiries welcome]', err);
  }

  return NextResponse.json({ ok: true, person }, { status: 201 });
}

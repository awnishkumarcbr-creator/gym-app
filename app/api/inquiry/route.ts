import { NextResponse } from 'next/server';
import { getDb, isUniqueViolation } from '@/lib/db';
import { todayIST } from '@/lib/date';
import { getSessionSecret, isOtpEnabled } from '@/lib/env';
import { verifyOtpToken } from '@/lib/otp';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendWelcomeMessage } from '@/lib/reminders';
import { getGymSettings } from '@/lib/settings';
import { validateInquiry } from '@/lib/validation';

// 10 public inquiries per 10 minutes per IP.
const INQUIRY_LIMIT = 10;
const INQUIRY_WINDOW_SECONDS = 10 * 60;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  // Hidden honeypot field: real users leave it empty. Pretend success so bots move on.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return NextResponse.json({ ok: true, duplicate: false, member_code: null });
  }

  // Explicit server-side enforcement: terms/consent MUST be accepted.
  if (body.consent !== true) {
    return NextResponse.json(
      {
        error: 'consent_required',
        message: 'You must accept the terms and conditions to continue.',
        errors: { consent: 'consent_required' },
      },
      { status: 400 },
    );
  }

  try {
    const allowed = await checkRateLimit(
      'inquiry',
      getClientIp(request),
      INQUIRY_LIMIT,
      INQUIRY_WINDOW_SECONDS,
    );
    if (!allowed) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }
  } catch (err) {
    console.error('[POST /api/inquiry rate limit]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const parsed = validateInquiry(body, { today: todayIST() });
  if (!parsed.ok) {
    return NextResponse.json({ error: 'validation_failed', errors: parsed.errors }, { status: 400 });
  }

  // When OTP is enabled, enforce a valid signed token bound to this exact normalized mobile.
  let mobileVerified = false;
  if (isOtpEnabled()) {
    const token = typeof body.otp_token === 'string' ? body.otp_token : '';
    if (!verifyOtpToken(token, parsed.data.mobile, getSessionSecret())) {
      return NextResponse.json({ error: 'otp_required' }, { status: 403 });
    }
    mobileVerified = true;
  }

  const db = getDb();
  const { data: existing } = await db
    .from('people')
    .select('status')
    .eq('mobile', parsed.data.mobile)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { ok: true, duplicate: true, inactive: existing.status === 'inactive' },
      { status: 200 },
    );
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
      mobile_verified: mobileVerified,
      status: 'inquiry',
    })
    .select('id, member_code, name, mobile, language')
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ ok: true, duplicate: true, inactive: false }, { status: 200 });
    }
    console.error('[POST /api/inquiry insert]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  try {
    await sendWelcomeMessage({
      id: String(data.id),
      name: String(data.name),
      mobile: String(data.mobile),
      language: data.language as 'hi' | 'en',
    });
  } catch (err) {
    console.error('[POST /api/inquiry welcome]', err);
  }

  return NextResponse.json(
    { ok: true, duplicate: false, member_code: String(data.member_code) },
    { status: 201 },
  );
}

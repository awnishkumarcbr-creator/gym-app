import { NextResponse } from 'next/server';
import { getDb, isUniqueViolation } from '@/lib/db';
import { todayIST } from '@/lib/date';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendWelcomeMessage } from '@/lib/reminders';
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

  const db = getDb();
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
      status: 'inquiry',
    })
    .select('id, member_code, name, mobile, language')
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      // Friendly duplicate message — never leak existing member details.
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }
    console.error('[POST /api/inquiry insert]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  // Send welcome template (respects DRY_RUN). Failure here must not fail the inquiry.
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

import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAppUrl, isForgotPasswordEnabled, sendPasswordResetEmail } from '@/lib/email';
import {
  RESET_TOKEN_TTL_MINUTES,
  generateResetToken,
  hashResetToken,
} from '@/lib/password-reset';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getGymSettings } from '@/lib/settings';

// Generic message returned whether or not the email exists.
const GENERIC_OK = {
  ok: true,
  message: 'If this email belongs to an admin, a reset link has been sent.',
};

const FORGOT_IP_LIMIT = 10;
const FORGOT_EMAIL_LIMIT = 5;
const FORGOT_WINDOW_SECONDS = 60 * 60;

export async function POST(request: Request) {
  if (!isForgotPasswordEnabled()) {
    return NextResponse.json({ error: 'email_not_configured' }, { status: 404 });
  }

  let body: { email?: unknown };
  try {
    body = (await request.json()) as { email?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || !email.includes('@')) {
    return NextResponse.json(GENERIC_OK, { status: 200 });
  }

  try {
    const ip = getClientIp(request);
    const [ipOk, emailOk] = await Promise.all([
      checkRateLimit('forgot_ip', ip, FORGOT_IP_LIMIT, FORGOT_WINDOW_SECONDS),
      checkRateLimit('forgot_email', email, FORGOT_EMAIL_LIMIT, FORGOT_WINDOW_SECONDS),
    ]);
    if (!ipOk || !emailOk) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }
  } catch (err) {
    console.error('[POST /api/auth/forgot rate limit]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const db = getDb();
  const { data: admin } = await db
    .from('admins')
    .select('id, email, is_active')
    .eq('email', email)
    .maybeSingle();

  // Never reveal whether the email exists or is disabled.
  if (!admin || admin.is_active === false) {
    return NextResponse.json(GENERIC_OK, { status: 200 });
  }

  const token = generateResetToken();
  const tokenHash = hashResetToken(token);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000).toISOString();

  const { error: insertErr } = await db.from('admin_password_resets').insert({
    admin_id: admin.id,
    token_hash: tokenHash,
    expires_at: expiresAt,
    used: false,
  });

  if (insertErr) {
    console.error('[POST /api/auth/forgot insert]', insertErr.message);
    return NextResponse.json(GENERIC_OK, { status: 200 });
  }

  const settings = await getGymSettings();
  const resetUrl = `${getAppUrl()}/admin/reset?token=${encodeURIComponent(token)}`;
  await sendPasswordResetEmail({
    to: String(admin.email),
    resetUrl,
    gymName: settings.gym_name,
  });

  return NextResponse.json(GENERIC_OK, { status: 200 });
}

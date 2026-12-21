import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSessionSecret, isOtpEnabled } from '@/lib/env';
import {
  OTP_MAX_ATTEMPTS,
  signOtpToken,
  verifyOtpHash,
} from '@/lib/otp';
import { normalizeMobile } from '@/lib/validation';

export async function POST(request: Request) {
  if (!isOtpEnabled()) {
    return NextResponse.json({ error: 'otp_disabled' }, { status: 404 });
  }

  let body: { mobile?: unknown; code?: unknown };
  try {
    body = (await request.json()) as { mobile?: unknown; code?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const mobile = normalizeMobile(body.mobile);
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!mobile || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'otp_invalid' }, { status: 400 });
  }

  const db = getDb();
  const nowIso = new Date().toISOString();

  const { data: otpRow, error: fetchErr } = await db
    .from('gym_otp_codes')
    .select('id, code_hash, expires_at, attempts, used')
    .eq('mobile', mobile)
    .eq('used', false)
    .gt('expires_at', nowIso)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchErr) {
    console.error('[POST /api/otp/verify fetch]', fetchErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  if (!otpRow) {
    return NextResponse.json({ error: 'otp_expired' }, { status: 400 });
  }

  const attempts = Number(otpRow.attempts);
  if (attempts >= OTP_MAX_ATTEMPTS) {
    await db.from('gym_otp_codes').update({ used: true }).eq('id', otpRow.id);
    return NextResponse.json({ error: 'otp_attempts_exceeded' }, { status: 400 });
  }

  const secret = getSessionSecret();
  const matches = verifyOtpHash(mobile, code, String(otpRow.code_hash), secret);

  if (!matches) {
    const nextAttempts = attempts + 1;
    const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
    await db
      .from('gym_otp_codes')
      .update({ attempts: nextAttempts, used: exhausted })
      .eq('id', otpRow.id);

    return NextResponse.json(
      {
        error: exhausted ? 'otp_attempts_exceeded' : 'otp_wrong',
        attempts_left: Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts),
      },
      { status: 400 },
    );
  }

  await db.from('gym_otp_codes').update({ used: true }).eq('id', otpRow.id);
  const otpToken = signOtpToken(mobile, secret);

  return NextResponse.json({ ok: true, otp_token: otpToken });
}

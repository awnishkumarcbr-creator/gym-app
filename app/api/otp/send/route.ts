import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSessionSecret, isOtpEnabled } from '@/lib/env';
import {
  OTP_MAX_PER_HOUR,
  OTP_RESEND_SECONDS,
  OTP_TTL_MINUTES,
  generateOtpCode,
  hashOtpCode,
} from '@/lib/otp';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { normalizeMobile } from '@/lib/validation';
import { sendWhatsAppAuthTemplate } from '@/lib/whatsapp/client';
import { WHATSAPP_OTP_TEMPLATE } from '@/lib/whatsapp/config';
import type { Lang } from '@/lib/types';

// Per-IP ceiling on top of per-mobile limits.
const OTP_IP_LIMIT = 15;
const OTP_IP_WINDOW_SECONDS = 60 * 60;

export async function POST(request: Request) {
  if (!isOtpEnabled()) {
    return NextResponse.json({ error: 'otp_disabled' }, { status: 404 });
  }

  let body: { mobile?: unknown; language?: unknown };
  try {
    body = (await request.json()) as { mobile?: unknown; language?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const mobile = normalizeMobile(body.mobile);
  if (!mobile) {
    return NextResponse.json({ error: 'mobile_invalid' }, { status: 400 });
  }
  const lang: Lang = body.language === 'hi' ? 'hi' : 'en';

  try {
    const ipAllowed = await checkRateLimit(
      'otp_ip',
      getClientIp(request),
      OTP_IP_LIMIT,
      OTP_IP_WINDOW_SECONDS,
    );
    if (!ipAllowed) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }
  } catch (err) {
    console.error('[POST /api/otp/send rate limit]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const db = getDb();
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { data: recent, error: recentErr } = await db
    .from('gym_otp_codes')
    .select('created_at')
    .eq('mobile', mobile)
    .gte('created_at', oneHourAgo)
    .order('created_at', { ascending: false });

  if (recentErr) {
    console.error('[POST /api/otp/send check]', recentErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const rows = recent ?? [];
  if (rows.length >= OTP_MAX_PER_HOUR) {
    return NextResponse.json({ error: 'otp_hourly_limit' }, { status: 429 });
  }

  if (rows.length > 0) {
    const lastMs = new Date(String(rows[0].created_at)).getTime();
    const elapsedSeconds = Math.floor((Date.now() - lastMs) / 1000);
    if (elapsedSeconds < OTP_RESEND_SECONDS) {
      return NextResponse.json(
        {
          error: 'otp_cooldown',
          retry_after: OTP_RESEND_SECONDS - elapsedSeconds,
        },
        { status: 429 },
      );
    }
  }

  const code = generateOtpCode();
  const secret = getSessionSecret();
  const codeHash = hashOtpCode(mobile, code, secret);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

  const { error: insertErr } = await db.from('gym_otp_codes').insert({
    mobile,
    code_hash: codeHash,
    expires_at: expiresAt,
    attempts: 0,
    used: false,
  });

  if (insertErr) {
    console.error('[POST /api/otp/send insert]', insertErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const template = WHATSAPP_OTP_TEMPLATE[lang];
  const result = await sendWhatsAppAuthTemplate(mobile, template, code);
  if (!result.ok) {
    return NextResponse.json({ error: 'otp_send_failed' }, { status: 502 });
  }

  // Never return the OTP code in the API response.
  return NextResponse.json({
    ok: true,
    expires_in: OTP_TTL_MINUTES * 60,
    resend_after: OTP_RESEND_SECONDS,
  });
}

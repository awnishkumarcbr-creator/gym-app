import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCronSecret, getWhatsAppMode } from '@/lib/env';
import { runDailyReminders } from '@/lib/reminders';

export const dynamic = 'force-dynamic';

function isAuthorized(request: Request): boolean {
  const secret = getCronSecret();
  if (!secret) return false;

  const header = request.headers.get('authorization') || '';
  const prefix = 'Bearer ';
  if (!header.startsWith(prefix)) return false;

  const token = header.slice(prefix.length);
  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Triggered daily by Vercel Cron at 03:30 UTC (09:00 AM IST).
 * Protected with `Authorization: Bearer <CRON_SECRET>`.
 * - Always cleans up expired OTP rows from `gym_otp_codes`.
 * - Sends automated WhatsApp API reminders ONLY when WHATSAPP_MODE="api".
 */
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let otpDeleted = 0;
  try {
    const db = getDb();
    const { data, error } = await db
      .from('gym_otp_codes')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .select('id');
    if (!error && data) {
      otpDeleted = data.length;
    }
  } catch (err) {
    console.error('[GET /api/cron/send-reminders otp cleanup]', err);
  }

  const mode = getWhatsAppMode();
  if (mode !== 'api') {
    return NextResponse.json({
      ok: true,
      mode,
      skipped: true,
      otpDeleted,
    });
  }

  try {
    const report = await runDailyReminders();
    return NextResponse.json({ ...report, mode, otpDeleted });
  } catch (err) {
    console.error('[GET /api/cron/send-reminders]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

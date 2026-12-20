import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCronSecret } from '@/lib/env';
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
 */
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const report = await runDailyReminders();
    return NextResponse.json(report);
  } catch (err) {
    console.error('[GET /api/cron/send-reminders]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

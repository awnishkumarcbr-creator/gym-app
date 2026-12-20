import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { runDailyReminders } from '@/lib/reminders';

/**
 * Admin-only test button endpoint.
 * Always executes in dry-run mode (never sends messages and never writes to message_log).
 */
export async function POST() {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  try {
    const report = await runDailyReminders({ dryRun: true });
    return NextResponse.json(report);
  } catch (err) {
    console.error('[POST /api/admin/reminders/run]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

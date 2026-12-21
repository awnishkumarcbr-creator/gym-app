import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { hashResetToken } from '@/lib/password-reset';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const MIN_PASSWORD_LENGTH = 10;
const RESET_IP_LIMIT = 15;
const RESET_WINDOW_SECONDS = 15 * 60;

export async function POST(request: Request) {
  let body: { token?: unknown; new_password?: unknown; confirm_password?: unknown };
  try {
    body = (await request.json()) as {
      token?: unknown;
      new_password?: unknown;
      confirm_password?: unknown;
    };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  try {
    const ok = await checkRateLimit('reset_ip', getClientIp(request), RESET_IP_LIMIT, RESET_WINDOW_SECONDS);
    if (!ok) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }
  } catch (err) {
    console.error('[POST /api/auth/reset rate limit]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const token = typeof body.token === 'string' ? body.token.trim() : '';
  const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
  const confirmPassword = typeof body.confirm_password === 'string' ? body.confirm_password : '';

  if (!token) {
    return NextResponse.json({ error: 'token_invalid' }, { status: 400 });
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json({ error: 'password_too_short' }, { status: 400 });
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ error: 'password_mismatch' }, { status: 400 });
  }

  const db = getDb();
  const tokenHash = hashResetToken(token);
  const nowIso = new Date().toISOString();

  const { data: resetRow, error: findErr } = await db
    .from('admin_password_resets')
    .select('id, admin_id, expires_at, used')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (findErr || !resetRow) {
    return NextResponse.json({ error: 'token_invalid' }, { status: 400 });
  }
  if (resetRow.used || String(resetRow.expires_at) <= nowIso) {
    return NextResponse.json({ error: 'token_expired' }, { status: 400 });
  }

  const { data: admin, error: adminErr } = await db
    .from('admins')
    .select('id, is_active, session_version')
    .eq('id', resetRow.admin_id)
    .maybeSingle();

  if (adminErr || !admin || admin.is_active === false) {
    return NextResponse.json({ error: 'token_invalid' }, { status: 400 });
  }

  // Mark token used first (atomic single-use check).
  const { data: marked, error: markErr } = await db
    .from('admin_password_resets')
    .update({ used: true })
    .eq('id', resetRow.id)
    .eq('used', false)
    .select('id')
    .maybeSingle();

  if (markErr || !marked) {
    return NextResponse.json({ error: 'token_expired' }, { status: 400 });
  }

  const newHash = await hashPassword(newPassword);
  const nextVersion = Number(admin.session_version ?? 1) + 1;

  const { error: updErr } = await db
    .from('admins')
    .update({
      password_hash: newHash,
      must_change_password: false,
      session_version: nextVersion,
      password_changed_at: nowIso,
    })
    .eq('id', admin.id);

  if (updErr) {
    console.error('[POST /api/auth/reset update]', updErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

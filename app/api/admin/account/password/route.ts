import { NextResponse } from 'next/server';
import {
  hashPassword,
  requireAdminApi,
  setSessionCookie,
  verifyPassword,
} from '@/lib/auth';
import { getDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const MIN_ADMIN_PASSWORD_LENGTH = 10;
const CHANGE_PW_LIMIT = 5;
const CHANGE_PW_WINDOW_SECONDS = 15 * 60;

export async function POST(request: Request) {
  const auth = await requireAdminApi({ allowMustChange: true });
  if (auth.response) return auth.response;

  let body: {
    current_password?: unknown;
    new_password?: unknown;
    confirm_password?: unknown;
  };
  try {
    body = (await request.json()) as {
      current_password?: unknown;
      new_password?: unknown;
      confirm_password?: unknown;
    };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const currentPassword = typeof body.current_password === 'string' ? body.current_password : '';
  const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
  const confirmPassword = typeof body.confirm_password === 'string' ? body.confirm_password : '';

  try {
    const ip = getClientIp(request);
    const [ipOk, adminOk] = await Promise.all([
      checkRateLimit('pw_change_ip', ip, CHANGE_PW_LIMIT, CHANGE_PW_WINDOW_SECONDS),
      checkRateLimit('pw_change_admin', auth.session.sub, CHANGE_PW_LIMIT, CHANGE_PW_WINDOW_SECONDS),
    ]);
    if (!ipOk || !adminOk) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }
  } catch (err) {
    console.error('[POST /api/admin/account/password rate limit]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  if (!currentPassword) {
    return NextResponse.json({ error: 'wrong_current_password' }, { status: 400 });
  }
  if (newPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return NextResponse.json({ error: 'password_too_short' }, { status: 400 });
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ error: 'password_mismatch' }, { status: 400 });
  }
  if (newPassword === currentPassword) {
    return NextResponse.json({ error: 'password_same' }, { status: 400 });
  }

  const db = getDb();
  const { data: admin, error: fetchErr } = await db
    .from('admins')
    .select('id, email, password_hash, session_version')
    .eq('id', auth.session.sub)
    .maybeSingle();

  if (fetchErr || !admin) {
    console.error('[POST /api/admin/account/password lookup]', fetchErr?.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const matches = await verifyPassword(currentPassword, String(admin.password_hash));
  if (!matches) {
    return NextResponse.json({ error: 'wrong_current_password' }, { status: 400 });
  }

  const newHash = await hashPassword(newPassword);
  const nextVersion = Number(admin.session_version ?? 1) + 1;

  const { error: updateErr } = await db
    .from('admins')
    .update({
      password_hash: newHash,
      session_version: nextVersion,
      password_changed_at: new Date().toISOString(),
      must_change_password: false,
    })
    .eq('id', admin.id);

  if (updateErr) {
    console.error('[POST /api/admin/account/password update]', updateErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  // Keep the CURRENT browser session signed in with the new session_version;
  // every other session is invalidated immediately on its next request.
  const response = NextResponse.json({ ok: true });
  setSessionCookie(response, {
    id: String(admin.id),
    email: String(admin.email),
    session_version: nextVersion,
    role: auth.session.role,
  });
  return response;
}

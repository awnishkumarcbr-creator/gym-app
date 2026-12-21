import { NextResponse } from 'next/server';
import { setSessionCookie, verifyPassword } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { AdminRole } from '@/lib/types';

// 10 login attempts per 15 minutes per IP and per email.
const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_SECONDS = 15 * 60;

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }

  try {
    const ip = getClientIp(request);
    const [ipAllowed, emailAllowed] = await Promise.all([
      checkRateLimit('login_ip', ip, LOGIN_LIMIT, LOGIN_WINDOW_SECONDS),
      checkRateLimit('login_email', email, LOGIN_LIMIT, LOGIN_WINDOW_SECONDS),
    ]);
    if (!ipAllowed || !emailAllowed) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }
  } catch (err) {
    console.error('[POST /api/auth/login rate limit]', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const db = getDb();
  let { data: admin, error } = await db
    .from('admins')
    .select('id, email, password_hash, session_version, role, is_active, must_change_password')
    .eq('email', email)
    .maybeSingle();

  // Backward compatibility before migration 0005 runs.
  if (error && (error.message.includes('role') || error.message.includes('is_active'))) {
    const fallback = await db
      .from('admins')
      .select('id, email, password_hash, session_version')
      .eq('email', email)
      .maybeSingle();
    admin = fallback.data
      ? {
          ...fallback.data,
          role: 'super_admin',
          is_active: true,
          must_change_password: false,
        }
      : null;
    error = fallback.error;
  }

  if (error) {
    console.error('[POST /api/auth/login query]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  if (!admin || admin.is_active === false) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }

  const valid = await verifyPassword(password, String(admin.password_hash));
  if (!valid) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }

  // Record last_login_at (ignore if column not migrated yet).
  void db
    .from('admins')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', admin.id);

  const role: AdminRole = admin.role === 'super_admin' ? 'super_admin' : 'admin';
  const mustChangePassword = Boolean(admin.must_change_password);

  const response = NextResponse.json({
    ok: true,
    email: String(admin.email),
    role,
    must_change_password: mustChangePassword,
  });
  setSessionCookie(response, {
    id: String(admin.id),
    email: String(admin.email),
    session_version: Number(admin.session_version ?? 1),
    role,
  });
  return response;
}

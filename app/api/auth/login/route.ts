import { NextResponse } from 'next/server';
import { setSessionCookie, verifyPassword } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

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
  const { data: admin, error } = await db
    .from('admins')
    .select('id, email, password_hash')
    .eq('email', email)
    .maybeSingle();

  if (error) {
    console.error('[POST /api/auth/login query]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  if (!admin) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }

  const valid = await verifyPassword(password, String(admin.password_hash));
  if (!valid) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, email: String(admin.email) });
  setSessionCookie(response, { id: String(admin.id), email: String(admin.email) });
  return response;
}

import { NextResponse } from 'next/server';
import { hashPassword, requireSuperAdminApi } from '@/lib/auth';
import { getDb, isUniqueViolation } from '@/lib/db';
import type { AdminRole } from '@/lib/types';

export const dynamic = 'force-dynamic';

const MIN_PASSWORD_LENGTH = 10;

export async function GET() {
  const auth = await requireSuperAdminApi();
  if (auth.response) return auth.response;

  const db = getDb();
  const { data, error } = await db
    .from('admins')
    .select('id, email, role, is_active, must_change_password, last_login_at, created_at')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[GET /api/admin/users]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ users: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireSuperAdminApi();
  if (auth.response) return auth.response;

  let body: { email?: unknown; role?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; role?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const role: AdminRole = body.role === 'super_admin' ? 'super_admin' : 'admin';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'invalid_email' }, { status: 400 });
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json({ error: 'password_too_short' }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  const db = getDb();
  const { data, error } = await db
    .from('admins')
    .insert({
      email,
      password_hash: passwordHash,
      role,
      is_active: true,
      must_change_password: true,
      session_version: 1,
    })
    .select('id, email, role, is_active, must_change_password, last_login_at, created_at')
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: 'duplicate_email' }, { status: 409 });
    }
    console.error('[POST /api/admin/users]', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, user: data }, { status: 201 });
}

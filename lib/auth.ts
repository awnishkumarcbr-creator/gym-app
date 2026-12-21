import 'server-only';

import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { getDb } from './db';
import { getSessionSecret } from './env';
import {
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type AdminSession,
} from './session-token';
import type { AdminRole } from './types';

export const SESSION_COOKIE_NAME = 'gymsathi_session';
const BCRYPT_ROUNDS = 12;

export type VerifiedAdminSession = AdminSession & {
  role: AdminRole;
  is_active: boolean;
  must_change_password: boolean;
};

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}

/**
 * Read and verify the current admin session from cookies.
 * Checks `session_version`, `is_active`, `role`, and `must_change_password` in the DB
 * so disabled admins and old sessions after password changes stop working immediately.
 */
export async function getAdminSession(): Promise<VerifiedAdminSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  let session: AdminSession | null = null;
  try {
    session = verifySessionToken(token, getSessionSecret());
  } catch {
    return null;
  }
  if (!session) return null;

  try {
    const db = getDb();
    let { data, error } = await db
      .from('admins')
      .select('session_version, role, is_active, must_change_password')
      .eq('id', session.sub)
      .maybeSingle();

    // Backward compatibility before migration 0005 runs.
    if (error && (error.message.includes('role') || error.message.includes('is_active'))) {
      const fb = await db
        .from('admins')
        .select('session_version')
        .eq('id', session.sub)
        .maybeSingle();
      if (fb.error && fb.error.message.includes('session_version')) {
        return {
          ...session,
          role: 'super_admin',
          is_active: true,
          must_change_password: false,
        };
      }
      data = fb.data
        ? {
            session_version: fb.data.session_version,
            role: 'super_admin',
            is_active: true,
            must_change_password: false,
          }
        : null;
      error = fb.error;
    }

    if (error || !data) return null;
    if (data.is_active === false) return null;

    const currentVersion = Number(data.session_version ?? 1);
    const tokenVersion = session.sv ?? 1;
    if (tokenVersion !== currentVersion) return null;

    return {
      ...session,
      role: (data.role === 'super_admin' ? 'super_admin' : 'admin') as AdminRole,
      is_active: true,
      must_change_password: Boolean(data.must_change_password),
    };
  } catch {
    return null;
  }
}

/** Use in /admin Server Components to enforce login. */
export async function requireAdminPage(): Promise<VerifiedAdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }
  return session;
}

/** Use in /admin/users Server Component to enforce super_admin role. */
export async function requireSuperAdminPage(): Promise<VerifiedAdminSession> {
  const session = await requireAdminPage();
  if (session.must_change_password) {
    redirect('/admin/account');
  }
  if (session.role !== 'super_admin') {
    redirect('/admin');
  }
  return session;
}

/** Use at the top of /api/admin/* route handlers to enforce login (+ must_change_password). */
export async function requireAdminApi(options: { allowMustChange?: boolean } = {}): Promise<
  | { session: VerifiedAdminSession; response?: undefined }
  | { session?: undefined; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      response: NextResponse.json({ error: 'unauthorized' }, { status: 401 }),
    };
  }
  if (session.must_change_password && !options.allowMustChange) {
    return {
      response: NextResponse.json({ error: 'password_change_required' }, { status: 403 }),
    };
  }
  return { session };
}

/** Use at the top of /api/admin/users/* route handlers to enforce super_admin role. */
export async function requireSuperAdminApi(): Promise<
  | { session: VerifiedAdminSession; response?: undefined }
  | { session?: undefined; response: NextResponse }
> {
  const auth = await requireAdminApi();
  if (auth.response) return auth;
  if (auth.session.role !== 'super_admin') {
    return {
      response: NextResponse.json({ error: 'forbidden' }, { status: 403 }),
    };
  }
  return auth;
}

/** Attach a signed HTTP-only session cookie to an API response. */
export function setSessionCookie(
  response: NextResponse,
  admin: { id: number | string; email: string; session_version?: number; role?: AdminRole },
): void {
  const token = signSessionToken(admin, getSessionSecret());
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

/** Clear the admin session cookie. */
export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

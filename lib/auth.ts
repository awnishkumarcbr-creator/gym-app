import 'server-only';

import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { getSessionSecret } from './env';
import {
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type AdminSession,
} from './session-token';

export const SESSION_COOKIE_NAME = 'gymsathi_session';
const BCRYPT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}

/** Read and verify the current admin session from cookies. Returns null if missing/invalid. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    return verifySessionToken(token, getSessionSecret());
  } catch {
    return null;
  }
}

/** Use in /admin Server Components to enforce login. */
export async function requireAdminPage(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }
  return session;
}

/** Use at the top of /api/admin/* route handlers to enforce login. */
export async function requireAdminApi(): Promise<
  { session: AdminSession; response?: undefined } | { session?: undefined; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      response: NextResponse.json({ error: 'unauthorized' }, { status: 401 }),
    };
  }
  return { session };
}

/** Attach a signed HTTP-only session cookie to an API response. */
export function setSessionCookie(
  response: NextResponse,
  admin: { id: number | string; email: string },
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

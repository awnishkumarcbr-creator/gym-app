/**
 * Signed admin session tokens (pure crypto, no Next.js imports so it can be unit tested).
 *
 * Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload, SESSION_SECRET))
 * The token lives in an HTTP-only cookie set by the login route.
 */

import { createHmac, timingSafeEqual } from 'node:crypto';

import type { AdminRole } from './types';

export const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
export const MIN_SESSION_SECRET_LENGTH = 32;

export type AdminSession = {
  sub: string; // admins.id as a string
  email: string;
  iat: number; // issued at, unix seconds
  exp: number; // expires at, unix seconds
  sv?: number; // session version for invalidating old sessions after password change
  role?: AdminRole;
};

function base64Url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function assertSecret(secret: string): void {
  if (typeof secret !== 'string' || secret.length < MIN_SESSION_SECRET_LENGTH) {
    throw new Error(`SESSION_SECRET must be at least ${MIN_SESSION_SECRET_LENGTH} characters long`);
  }
}

export function signSessionToken(
  admin: { id: string | number; email: string; session_version?: number; role?: AdminRole },
  secret: string,
  nowMs: number = Date.now(),
  ttlSeconds: number = SESSION_TTL_SECONDS,
): string {
  assertSecret(secret);
  const iat = Math.floor(nowMs / 1000);
  const payload: AdminSession = {
    sub: String(admin.id),
    email: admin.email,
    iat,
    exp: iat + ttlSeconds,
    ...(typeof admin.session_version === 'number' ? { sv: admin.session_version } : {}),
    ...(admin.role ? { role: admin.role } : {}),
  };
  const encoded = base64Url(JSON.stringify(payload));
  return `${encoded}.${sign(encoded, secret)}`;
}

/** Returns the payload when the signature is valid and the token is not expired. */
export function verifySessionToken(
  token: string | null | undefined,
  secret: string,
  nowMs: number = Date.now(),
): AdminSession | null {
  if (!token || typeof token !== 'string') return null;
  try {
    assertSecret(secret);
  } catch {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expected = sign(encoded, secret);
  const givenBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (givenBuf.length !== expectedBuf.length || !timingSafeEqual(givenBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<AdminSession>;
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    const nowSeconds = Math.floor(nowMs / 1000);
    if (payload.exp <= nowSeconds) return null;
    return payload as AdminSession;
  } catch {
    return null;
  }
}

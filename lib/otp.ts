/**
 * WhatsApp OTP cryptographic helpers.
 * - Codes are generated with crypto.randomInt (never Math.random).
 * - Only salted SHA-256 hashes are stored in `gym_otp_codes`.
 * - Verification uses constant-time comparison.
 * - Verified tokens are HMAC-SHA256 signed, expire in 15 minutes, and bind to the normalized mobile.
 */

import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto';

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_SECONDS = 45;
export const OTP_MAX_PER_HOUR = 3;
export const OTP_TOKEN_TTL_SECONDS = 15 * 60;

export function generateOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

export function hashOtpCode(mobile: string, code: string, secret: string): string {
  return createHash('sha256')
    .update(`${secret}:otp:${mobile}:${code}`)
    .digest('hex');
}

export function verifyOtpHash(
  mobile: string,
  code: string,
  expectedHash: string,
  secret: string,
): boolean {
  const actualHash = hashOtpCode(mobile, code, secret);
  const a = Buffer.from(actualHash, 'utf8');
  const b = Buffer.from(expectedHash, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

type OtpTokenPayload = {
  mobile: string;
  exp: number;
};

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(`otp_token:${payload}`).digest('base64url');
}

export function signOtpToken(
  mobile: string,
  secret: string,
  nowMs: number = Date.now(),
  ttlSeconds: number = OTP_TOKEN_TTL_SECONDS,
): string {
  const payload: OtpTokenPayload = {
    mobile,
    exp: Math.floor(nowMs / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${sign(encoded, secret)}`;
}

/** Verify token signature, expiry, and exact match to the normalized mobile number. */
export function verifyOtpToken(
  token: string | null | undefined,
  expectedMobile: string,
  secret: string,
  nowMs: number = Date.now(),
): boolean {
  if (!token || typeof token !== 'string' || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return false;

  const expectedSig = sign(encoded, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as Partial<OtpTokenPayload>;
    if (typeof payload.mobile !== 'string' || typeof payload.exp !== 'number') {
      return false;
    }
    if (payload.mobile !== expectedMobile) return false;
    if (payload.exp <= Math.floor(nowMs / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

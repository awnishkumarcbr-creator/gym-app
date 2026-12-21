/**
 * Pure crypto helpers for admin password reset tokens and temporary passwords.
 */

import { createHash, randomBytes, randomInt } from 'node:crypto';

export const RESET_TOKEN_TTL_MINUTES = 30;

/** Generate a 32-byte cryptographically random reset token (URL-safe base64). */
export function generateResetToken(): string {
  return randomBytes(32).toString('base64url');
}

/** SHA-256 hash stored in `admin_password_resets.token_hash` (raw token is never stored). */
export function hashResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Generate a strong random temporary password (14 chars, mixed classes). */
export function generateTempPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*';
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[randomInt(upper.length)],
    lower[randomInt(lower.length)],
    digits[randomInt(digits.length)],
    symbols[randomInt(symbols.length)],
  ];
  while (chars.length < length) {
    chars.push(all[randomInt(all.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

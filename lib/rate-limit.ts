import 'server-only';

import { createHash } from 'node:crypto';
import { getDb } from './db';

/** Extract the best-effort client IP from reverse-proxy headers (Vercel sets x-forwarded-for). */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

/**
 * Hash the bucket key so raw IP addresses (or emails) are never stored in `rate_limits`.
 * Uses SESSION_SECRET as salt when available so buckets cannot be guessed offline.
 */
export function makeRateLimitBucket(scope: string, identifier: string): string {
  const salt = process.env.SESSION_SECRET || 'gymsathi-rate-limit';
  const digest = createHash('sha256')
    .update(`${salt}:${scope}:${identifier.trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 32);
  return `${scope}:${digest}`;
}

/**
 * Atomic fixed-window check backed by Postgres `consume_rate_limit()`.
 * Returns true if the request is allowed, false when over the limit.
 */
export async function checkRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const db = getDb();
  const bucket = makeRateLimitBucket(scope, identifier);
  const { data, error } = await db.rpc('consume_rate_limit', {
    p_bucket: bucket,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    throw new Error(`Rate limit check failed: ${error.message}`);
  }

  return data === true;
}

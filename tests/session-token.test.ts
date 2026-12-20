import { describe, expect, it } from 'vitest';
import {
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
} from '@/lib/session-token';

const SECRET = 'test-secret-that-is-at-least-32-characters-long!!';
const NOW = Date.UTC(2026, 11, 20, 10, 0, 0);

describe('admin session tokens', () => {
  it('signs and verifies a token', () => {
    const token = signSessionToken({ id: 7, email: 'owner@example.com' }, SECRET, NOW);
    const session = verifySessionToken(token, SECRET, NOW + 1000);
    expect(session).toEqual({
      sub: '7',
      email: 'owner@example.com',
      iat: Math.floor(NOW / 1000),
      exp: Math.floor(NOW / 1000) + SESSION_TTL_SECONDS,
    });
  });

  it('rejects a tampered payload', () => {
    const token = signSessionToken({ id: 1, email: 'a@b.com' }, SECRET, NOW);
    const [payload, sig] = token.split('.');
    const evil = Buffer.from(
      JSON.stringify({ sub: '1', email: 'evil@x.com', iat: 0, exp: 9_999_999_999 }),
    ).toString('base64url');
    expect(verifySessionToken(`${evil}.${sig}`, SECRET, NOW)).toBeNull();
    expect(verifySessionToken(`${payload}.${sig}x`, SECRET, NOW)).toBeNull();
  });

  it('rejects a token signed with another secret', () => {
    const token = signSessionToken({ id: 1, email: 'a@b.com' }, SECRET, NOW);
    expect(verifySessionToken(token, 'another-secret-that-is-also-32-chars!!', NOW)).toBeNull();
  });

  it('rejects expired tokens at the exact expiry second', () => {
    const token = signSessionToken({ id: 1, email: 'a@b.com' }, SECRET, NOW, 60);
    expect(verifySessionToken(token, SECRET, NOW + 59_000)).not.toBeNull();
    expect(verifySessionToken(token, SECRET, NOW + 60_000)).toBeNull();
  });

  it('rejects malformed tokens and short secrets', () => {
    expect(verifySessionToken('', SECRET, NOW)).toBeNull();
    expect(verifySessionToken('abc', SECRET, NOW)).toBeNull();
    expect(verifySessionToken('a.b.c', SECRET, NOW)).toBeNull();
    expect(verifySessionToken('e30.', SECRET, NOW)).toBeNull();
    expect(() => signSessionToken({ id: 1, email: 'a@b.com' }, 'short', NOW)).toThrow();
    expect(verifySessionToken('x.y', 'short', NOW)).toBeNull();
  });
});

/**
 * Pure logo upload validation and data URL helpers.
 * Supports PNG, JPG/JPEG, and sanitized SVG up to 300 KB.
 */

export const MAX_LOGO_BYTES = 300 * 1024; // 300 KB
export const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'] as const;
export type AllowedLogoType = (typeof ALLOWED_LOGO_TYPES)[number];

export type LogoValidationResult =
  | { ok: true; mimeType: AllowedLogoType; dataUrl: string }
  | { ok: false; error: 'logo_missing' | 'logo_too_large' | 'logo_invalid_type' | 'logo_unsafe_svg' };

export function validateLogoBuffer(
  buffer: Buffer,
  declaredMime: string,
): LogoValidationResult {
  if (buffer.length === 0) {
    return { ok: false, error: 'logo_missing' };
  }
  if (buffer.length > MAX_LOGO_BYTES) {
    return { ok: false, error: 'logo_too_large' };
  }

  const normalizedMime = declaredMime.trim().toLowerCase() === 'image/jpg'
    ? 'image/jpeg'
    : declaredMime.trim().toLowerCase();

  // Check PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return {
      ok: true,
      mimeType: 'image/png',
      dataUrl: `data:image/png;base64,${buffer.toString('base64')}`,
    };
  }

  // Check JPEG magic bytes: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return {
      ok: true,
      mimeType: 'image/jpeg',
      dataUrl: `data:image/jpeg;base64,${buffer.toString('base64')}`,
    };
  }

  // Check SVG text safely
  if (normalizedMime === 'image/svg+xml') {
    const text = buffer.toString('utf8');
    if (!/<svg[\s>]/i.test(text)) {
      return { ok: false, error: 'logo_invalid_type' };
    }
    // Reject scripts, foreignObject, and inline event handlers.
    if (
      /<script[\s>]/i.test(text) ||
      /<foreignObject[\s>]/i.test(text) ||
      /\bon[a-z]+\s*=/i.test(text) ||
      /javascript:/i.test(text)
    ) {
      return { ok: false, error: 'logo_unsafe_svg' };
    }
    return {
      ok: true,
      mimeType: 'image/svg+xml',
      dataUrl: `data:image/svg+xml;base64,${buffer.toString('base64')}`,
    };
  }

  return { ok: false, error: 'logo_invalid_type' };
}

/** Parse a stored data URL back into mimeType + binary Buffer for /api/logo. */
export function parseLogoDataUrl(dataUrl: string): { mimeType: string; bytes: Buffer } | null {
  const match = /^data:(image\/(?:png|jpeg|svg\+xml));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  return {
    mimeType: match[1],
    bytes: Buffer.from(match[2], 'base64'),
  };
}

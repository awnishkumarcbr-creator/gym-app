import { NextResponse } from 'next/server';
import { parseLogoDataUrl } from '@/lib/logo';
import { getGymSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

/**
 * Public cached route serving the uploaded gym logo from `gym_settings.logo_data`.
 * Falls back to redirecting to an existing `logo_url` if present.
 */
export async function GET() {
  const settings = await getGymSettings();

  if (settings.logo_data) {
    const parsed = parseLogoDataUrl(settings.logo_data);
    if (!parsed) {
      return new NextResponse('Invalid logo data', { status: 404 });
    }

    const headers: Record<string, string> = {
      'Content-Type': parsed.mimeType,
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
    };
    if (settings.updated_at) {
      headers.ETag = `"${settings.updated_at}"`;
    }
    if (parsed.mimeType === 'image/svg+xml') {
      headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
    }

    return new NextResponse(new Uint8Array(parsed.bytes), { status: 200, headers });
  }

  if (settings.logo_url && /^https?:\/\//i.test(settings.logo_url)) {
    return NextResponse.redirect(settings.logo_url, 302);
  }

  return new NextResponse('Logo not found', { status: 404 });
}

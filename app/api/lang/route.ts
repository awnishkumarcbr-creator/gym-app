import { NextResponse } from 'next/server';
import { LANG_COOKIE_NAME } from '@/lib/i18n/messages';

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

export async function POST(request: Request) {
  let body: { lang?: unknown };
  try {
    body = (await request.json()) as { lang?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (body.lang !== 'hi' && body.lang !== 'en') {
    return NextResponse.json({ error: 'language_invalid' }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true, lang: body.lang });
  response.cookies.set(LANG_COOKIE_NAME, body.lang, {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  });
  return response;
}

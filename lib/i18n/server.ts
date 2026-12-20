import 'server-only';

import { cookies } from 'next/headers';
import { DEFAULT_LANG, LANG_COOKIE_NAME } from './messages';
import type { Lang } from '../types';

export async function getServerLang(): Promise<Lang> {
  const store = await cookies();
  const value = store.get(LANG_COOKIE_NAME)?.value;
  return value === 'hi' || value === 'en' ? value : DEFAULT_LANG;
}

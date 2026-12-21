import 'server-only';

import { getDb } from './db';
import { DEFAULT_TERMS_EN, DEFAULT_TERMS_HI } from './terms';
import type { GymSettings } from './types';

export const DEFAULT_GYM_SETTINGS: GymSettings = {
  id: 1,
  gym_name: 'GymSathi',
  gym_name_hi: null,
  logo_url: null,
  logo_data: null,
  owner_phone: null,
  address: null,
  receipt_footer: null,
  terms_en: DEFAULT_TERMS_EN,
  terms_hi: DEFAULT_TERMS_HI,
  terms_version: 1,
};

/**
 * Load the single-row `gym_settings` record.
 * Falls back safely if migration 0003 or 0004 has not been run yet.
 */
export async function getGymSettings(): Promise<GymSettings> {
  const fallbackName = process.env.GYM_NAME?.trim() || DEFAULT_GYM_SETTINGS.gym_name;
  try {
    const db = getDb();
    let result = await db
      .from('gym_settings')
      .select(
        'id, gym_name, gym_name_hi, logo_url, logo_data, owner_phone, address, receipt_footer, terms_en, terms_hi, terms_version, updated_at',
      )
      .eq('id', 1)
      .maybeSingle();

    // Backward compatibility before migration 0004 runs.
    if (result.error) {
      result = (await db
        .from('gym_settings')
        .select('id, gym_name, gym_name_hi, logo_url, owner_phone, address, receipt_footer, updated_at')
        .eq('id', 1)
        .maybeSingle()) as typeof result;
    }

    const data = result.data;
    if (result.error || !data) {
      return { ...DEFAULT_GYM_SETTINGS, gym_name: fallbackName };
    }

    const rec = data as Record<string, unknown>;
    return {
      id: Number(rec.id),
      gym_name: String(rec.gym_name || fallbackName),
      gym_name_hi: rec.gym_name_hi ? String(rec.gym_name_hi) : null,
      logo_url: rec.logo_url ? String(rec.logo_url) : null,
      logo_data: rec.logo_data ? String(rec.logo_data) : null,
      owner_phone: rec.owner_phone ? String(rec.owner_phone) : null,
      address: rec.address ? String(rec.address) : null,
      receipt_footer: rec.receipt_footer ? String(rec.receipt_footer) : null,
      terms_en: rec.terms_en ? String(rec.terms_en) : DEFAULT_TERMS_EN,
      terms_hi: rec.terms_hi ? String(rec.terms_hi) : DEFAULT_TERMS_HI,
      terms_version: rec.terms_version ? Number(rec.terms_version) : 1,
      updated_at: rec.updated_at ? String(rec.updated_at) : undefined,
    };
  } catch {
    return { ...DEFAULT_GYM_SETTINGS, gym_name: fallbackName };
  }
}

/** Pick the display gym name for a given language. */
export function resolveGymName(
  settings: Pick<GymSettings, 'gym_name' | 'gym_name_hi'>,
  lang: 'hi' | 'en',
): string {
  if (lang === 'hi' && settings.gym_name_hi?.trim()) {
    return settings.gym_name_hi.trim();
  }
  return settings.gym_name;
}

/**
 * Resolve the lightweight image URL for logos (never sends raw base64 to client props).
 * Uploaded `logo_data` takes priority via /api/logo; falls back to existing `logo_url`.
 */
export function resolveLogoSrc(
  settings: Pick<GymSettings, 'logo_data' | 'logo_url' | 'updated_at'>,
): string | null {
  if (settings.logo_data) {
    const stamp = settings.updated_at ? encodeURIComponent(settings.updated_at) : '1';
    return `/api/logo?v=${stamp}`;
  }
  return settings.logo_url || null;
}

/** Strip raw base64 logo_data before passing settings into client components. */
export function toClientSettings(settings: GymSettings): GymSettings {
  return {
    ...settings,
    logo_data: null,
    logo_url: resolveLogoSrc(settings),
  };
}

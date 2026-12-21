import 'server-only';

import type { WhatsAppMode } from './types';

/**
 * Centralized server-only environment helpers.
 * None of these values are ever prefixed with NEXT_PUBLIC_ or sent to the browser.
 */

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getSupabaseEnv(): { url: string; serviceRoleKey: string } {
  return {
    url: requireEnv('SUPABASE_URL'),
    serviceRoleKey: requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
  };
}

export function getSessionSecret(): string {
  return requireEnv('SESSION_SECRET');
}

export function getCronSecret(): string | null {
  const value = process.env.CRON_SECRET?.trim();
  return value || null;
}

/** Defaults to true so messages are only logged until you explicitly set DRY_RUN=false. */
export function isDryRun(): boolean {
  return process.env.DRY_RUN?.trim().toLowerCase() !== 'false';
}

/** Defaults to true; set REMIND_DUES=false to skip due_reminder messages in daily cron. */
export function shouldRemindDues(): boolean {
  return process.env.REMIND_DUES?.trim().toLowerCase() !== 'false';
}

export function getWhatsAppEnv(): {
  token: string;
  phoneNumberId: string;
  apiVersion: string;
} {
  return {
    token: process.env.WHATSAPP_TOKEN?.trim() || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '',
    apiVersion: process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0',
  };
}

export function getGymName(): string {
  return process.env.GYM_NAME?.trim() || 'GymSathi';
}

/** "manual" (default) or "api". Manual click-to-chat buttons remain available in both modes. */
export function getWhatsAppMode(): WhatsAppMode {
  return process.env.WHATSAPP_MODE?.trim().toLowerCase() === 'api' ? 'api' : 'manual';
}

/** Defaults to false so public inquiry works directly until Meta auth template is approved. */
export function isOtpEnabled(): boolean {
  return process.env.OTP_ENABLED?.trim().toLowerCase() === 'true';
}

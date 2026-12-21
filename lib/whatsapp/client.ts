import 'server-only';

import { getWhatsAppEnv, isDryRun } from '../env';
import type { WhatsAppTemplate } from './config';

export type WhatsAppSendResult = {
  ok: boolean;
  dryRun: boolean;
  status: 'sent' | 'failed';
  messageId?: string;
  error?: string;
};

/** Meta Cloud API expects digits only without a leading "+", e.g. "919876543210". */
export function toWhatsAppRecipient(mobile: string): string {
  return mobile.replace(/\D/g, '');
}

/**
 * Send a WhatsApp template message via Meta's Business Cloud API.
 * When dryRun is true (default), only logs to the server console and makes no HTTP call.
 */
export async function sendWhatsAppTemplate(
  toMobile: string,
  template: WhatsAppTemplate,
  options: { dryRun?: boolean; fetchImpl?: typeof fetch } = {},
): Promise<WhatsAppSendResult> {
  const dryRun = options.dryRun ?? isDryRun();
  const recipient = toWhatsAppRecipient(toMobile);

  if (dryRun) {
    console.info('[WhatsApp DRY_RUN]', {
      to: recipient,
      template: template.name,
      language: template.languageCode,
      params: template.params,
    });
    return { ok: true, dryRun: true, status: 'sent' };
  }

  const { token, phoneNumberId, apiVersion } = getWhatsAppEnv();
  if (!token || !phoneNumberId) {
    const error = 'Missing WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID';
    console.error('[WhatsApp ERROR]', error);
    return { ok: false, dryRun: false, status: 'failed', error };
  }

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    to: recipient,
    type: 'template',
    template: {
      name: template.name,
      language: { code: template.languageCode },
      components:
        template.params.length > 0
          ? [
              {
                type: 'body',
                parameters: template.params.map((text) => ({ type: 'text', text })),
              },
            ]
          : [],
    },
  };

  const fetchImpl = options.fetchImpl ?? fetch;

  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = (await res.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string };
    };

    if (!res.ok) {
      const error = json.error?.message || `HTTP ${res.status}`;
      console.error('[WhatsApp ERROR]', { to: recipient, template: template.name, error });
      return { ok: false, dryRun: false, status: 'failed', error };
    }

    return {
      ok: true,
      dryRun: false,
      status: 'sent',
      messageId: json.messages?.[0]?.id,
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Network error';
    console.error('[WhatsApp ERROR]', { to: recipient, template: template.name, error });
    return { ok: false, dryRun: false, status: 'failed', error };
  }
}

/**
 * Send a WhatsApp AUTHENTICATION template (copy-code button) for OTP verification.
 * With DRY_RUN=true: never calls Meta, and only prints the code in the server terminal
 * when NODE_ENV === 'development'.
 */
export async function sendWhatsAppAuthTemplate(
  toMobile: string,
  template: { name: string; languageCode: string },
  otpCode: string,
  options: { dryRun?: boolean; fetchImpl?: typeof fetch } = {},
): Promise<WhatsAppSendResult> {
  const dryRun = options.dryRun ?? isDryRun();
  const recipient = toWhatsAppRecipient(toMobile);

  if (dryRun) {
    if (process.env.NODE_ENV === 'development') {
      console.info('[WhatsApp OTP DRY_RUN dev]', {
        to: recipient,
        template: template.name,
        code: otpCode,
      });
    }
    return { ok: true, dryRun: true, status: 'sent' };
  }

  const { token, phoneNumberId, apiVersion } = getWhatsAppEnv();
  if (!token || !phoneNumberId) {
    return {
      ok: false,
      dryRun: false,
      status: 'failed',
      error: 'Missing WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID',
    };
  }

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    to: recipient,
    type: 'template',
    template: {
      name: template.name,
      language: { code: template.languageCode },
      components: [
        {
          type: 'body',
          parameters: [{ type: 'text', text: otpCode }],
        },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: otpCode }],
        },
      ],
    },
  };

  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = (await res.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        ok: false,
        dryRun: false,
        status: 'failed',
        error: json.error?.message || `HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      dryRun: false,
      status: 'sent',
      messageId: json.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      ok: false,
      dryRun: false,
      status: 'failed',
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

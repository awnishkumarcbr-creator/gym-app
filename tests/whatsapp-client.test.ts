import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { sendWhatsAppTemplate, toWhatsAppRecipient } from '@/lib/whatsapp/client';

describe('WhatsApp Cloud API client', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('normalizes recipient number to digits only', () => {
    expect(toWhatsAppRecipient('+919876543210')).toBe('919876543210');
  });

  it('skips HTTP call when dryRun is true', async () => {
    const fetchSpy = vi.fn();
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

    const result = await sendWhatsAppTemplate(
      '+919876543210',
      { name: 'gym_welcome_en', languageCode: 'en_US', params: ['Amit', 'GymSathi'] },
      { dryRun: true, fetchImpl: fetchSpy as unknown as typeof fetch },
    );

    expect(result).toEqual({ ok: true, dryRun: true, status: 'sent' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(infoSpy).toHaveBeenCalled();
  });

  it('sends Meta template payload when dryRun is false', async () => {
    process.env.WHATSAPP_TOKEN = 'test-token';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '123456';
    process.env.WHATSAPP_API_VERSION = 'v21.0';

    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ messages: [{ id: 'wamid.123' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await sendWhatsAppTemplate(
      '+919876543210',
      { name: 'gym_welcome_en', languageCode: 'en_US', params: ['Amit', 'GymSathi'] },
      { dryRun: false, fetchImpl: fetchSpy as unknown as typeof fetch },
    );

    expect(result).toEqual({ ok: true, dryRun: false, status: 'sent', messageId: 'wamid.123' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v21.0/123456/messages');
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      messaging_product: 'whatsapp',
      to: '919876543210',
      type: 'template',
      template: {
        name: 'gym_welcome_en',
        language: { code: 'en_US' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: 'Amit' },
              { type: 'text', text: 'GymSathi' },
            ],
          },
        ],
      },
    });
  });

  it('returns failed cleanly when credentials are missing', async () => {
    delete process.env.WHATSAPP_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const result = await sendWhatsAppTemplate(
      '+919876543210',
      { name: 'gym_welcome_en', languageCode: 'en_US', params: ['Amit', 'GymSathi'] },
      { dryRun: false },
    );

    expect(result.ok).toBe(false);
    expect(result.status).toBe('failed');
  });
});

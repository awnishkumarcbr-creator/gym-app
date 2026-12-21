import { describe, expect, it } from 'vitest';
import {
  WHATSAPP_TEMPLATES,
  buildWhatsAppTemplate,
  type ApiMessageKind,
  type WhatsAppTemplateContext,
} from '@/lib/whatsapp/config';
import type { Lang } from '@/lib/types';

const KINDS: ApiMessageKind[] = [
  'welcome',
  'trial_followup',
  'expiry_5',
  'expiry_2',
  'expiry_1',
  'due_reminder',
];
const LANGS: Lang[] = ['hi', 'en'];

const ctx: WhatsAppTemplateContext = {
  name: 'Amit Sharma',
  gymName: 'GymSathi',
  planName: 'Monthly',
  endDate: '2026-12-25',
  due: 400,
};

describe('WhatsApp template config', () => {
  it('defines Hindi and English templates for every message kind', () => {
    for (const kind of KINDS) {
      for (const lang of LANGS) {
        const def = WHATSAPP_TEMPLATES[kind][lang];
        expect(def.name.length).toBeGreaterThan(3);
        expect(def.languageCode).toBe(lang === 'hi' ? 'hi' : 'en_US');
      }
    }
  });

  it('uses unique template names', () => {
    const names = KINDS.flatMap((k) => LANGS.map((l) => WHATSAPP_TEMPLATES[k][l].name));
    expect(new Set(names).size).toBe(names.length);
  });

  it('builds welcome and trial templates with name and gym name', () => {
    expect(buildWhatsAppTemplate('welcome', 'hi', ctx)).toEqual({
      name: 'gym_welcome_hi',
      languageCode: 'hi',
      params: ['Amit Sharma', 'GymSathi'],
    });
    expect(buildWhatsAppTemplate('trial_followup', 'en', ctx)).toEqual({
      name: 'gym_trial_followup_en',
      languageCode: 'en_US',
      params: ['Amit Sharma', 'GymSathi'],
    });
  });

  it('builds expiry templates with name, plan, formatted end date and gym name', () => {
    const msg = buildWhatsAppTemplate('expiry_2', 'en', ctx);
    expect(msg.name).toBe('gym_expiry_2_en');
    expect(msg.params).toHaveLength(4);
    expect(msg.params[0]).toBe('Amit Sharma');
    expect(msg.params[1]).toBe('Monthly');
    expect(msg.params[2]).toContain('2026');
    expect(msg.params[3]).toBe('GymSathi');

    const hi = buildWhatsAppTemplate('expiry_1', 'hi', ctx);
    expect(hi.name).toBe('gym_expiry_1_hi');
    expect(hi.params[2]).toContain('2026');
  });

  it('builds due reminders with an INR amount', () => {
    expect(buildWhatsAppTemplate('due_reminder', 'en', ctx)).toEqual({
      name: 'gym_due_reminder_en',
      languageCode: 'en_US',
      params: ['Amit Sharma', 'Monthly', '₹400', 'GymSathi'],
    });
  });

  it('flattens newlines and tabs inside parameters', () => {
    const msg = buildWhatsAppTemplate('welcome', 'en', {
      ...ctx,
      name: 'Amit\n\tSharma',
    });
    expect(msg.params[0]).toBe('Amit Sharma');
  });
});

/**
 * ============================================================================
 *  WhatsApp template configuration — THE ONE FILE TO EDIT when template names
 *  or variable order change.
 * ============================================================================
 *
 * Every message kind has a Hindi and an English template. For each template we
 * store:
 *   name         -> exact template name approved in Meta WhatsApp Manager
 *   languageCode -> Meta language code ("hi" for Hindi, "en_US" for English)
 *   bodyParams   -> function returning the {{1}}, {{2}}, ... variables in order
 *
 * The README contains ready-to-paste sample copy for all 12 templates.
 * If you rename a template in Meta, change it here too.
 */

import { formatDate, formatINR } from '../date';
import type { Lang, MessageKind } from '../types';

export type WhatsAppTemplateContext = {
  name: string;
  gymName: string;
  planName?: string;
  endDate?: string;
  newEndDate?: string;
  date?: string;
  amount?: number;
  total?: number;
  paid?: number;
  due?: number;
  days?: number;
};

export type WhatsAppTemplateDef = {
  name: string;
  languageCode: string;
  bodyParams: (ctx: WhatsAppTemplateContext) => string[];
};

export type WhatsAppTemplate = {
  name: string;
  languageCode: string;
  params: string[];
};

const HI_DATE = (ctx: WhatsAppTemplateContext) => formatDate(ctx.endDate, 'hi');
const EN_DATE = (ctx: WhatsAppTemplateContext) => formatDate(ctx.endDate, 'en');

export type ApiMessageKind = Exclude<MessageKind, 'overdue'>;

export const WHATSAPP_TEMPLATES: Record<ApiMessageKind, Record<Lang, WhatsAppTemplateDef>> = {
  // Sent right after a new inquiry is saved (public form or admin).
  // {{1}} = person's name, {{2}} = gym name
  welcome: {
    hi: {
      name: 'gym_welcome_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [ctx.name, ctx.gymName],
    },
    en: {
      name: 'gym_welcome_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [ctx.name, ctx.gymName],
    },
  },

  // Sent by the daily job when a trial has ended and the person is not a member yet.
  // {{1}} = person's name, {{2}} = gym name
  trial_followup: {
    hi: {
      name: 'gym_trial_followup_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [ctx.name, ctx.gymName],
    },
    en: {
      name: 'gym_trial_followup_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [ctx.name, ctx.gymName],
    },
  },

  // Expiry reminders, sent when the membership ends in exactly 5, 2 or 1 days.
  // {{1}} = name, {{2}} = plan name, {{3}} = end date, {{4}} = gym name
  expiry_5: {
    hi: {
      name: 'gym_expiry_5_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', HI_DATE(ctx), ctx.gymName],
    },
    en: {
      name: 'gym_expiry_5_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', EN_DATE(ctx), ctx.gymName],
    },
  },
  expiry_2: {
    hi: {
      name: 'gym_expiry_2_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', HI_DATE(ctx), ctx.gymName],
    },
    en: {
      name: 'gym_expiry_2_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', EN_DATE(ctx), ctx.gymName],
    },
  },
  expiry_1: {
    hi: {
      name: 'gym_expiry_1_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', HI_DATE(ctx), ctx.gymName],
    },
    en: {
      name: 'gym_expiry_1_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', EN_DATE(ctx), ctx.gymName],
    },
  },

  // Outstanding fee reminder for an active membership.
  // {{1}} = name, {{2}} = plan name, {{3}} = due amount (e.g. ₹400), {{4}} = gym name
  due_reminder: {
    hi: {
      name: 'gym_due_reminder_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', formatINR(ctx.due ?? 0), ctx.gymName],
    },
    en: {
      name: 'gym_due_reminder_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [ctx.name, ctx.planName ?? '', formatINR(ctx.due ?? 0), ctx.gymName],
    },
  },

  // UTILITY template: Payment receipt sent after collecting a payment.
  // {{1}} = name, {{2}} = amount, {{3}} = date, {{4}} = total, {{5}} = paid, {{6}} = due, {{7}} = gym name
  payment_received: {
    hi: {
      name: 'gym_payment_received_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [
        ctx.name,
        formatINR(ctx.amount ?? 0),
        formatDate(ctx.date, 'hi'),
        formatINR(ctx.total ?? 0),
        formatINR(ctx.paid ?? 0),
        formatINR(Math.max(0, ctx.due ?? 0)),
        ctx.gymName,
      ],
    },
    en: {
      name: 'gym_payment_received_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [
        ctx.name,
        formatINR(ctx.amount ?? 0),
        formatDate(ctx.date, 'en'),
        formatINR(ctx.total ?? 0),
        formatINR(ctx.paid ?? 0),
        formatINR(Math.max(0, ctx.due ?? 0)),
        ctx.gymName,
      ],
    },
  },

  // UTILITY template: Membership extended confirmation.
  // {{1}} = name, {{2}} = days, {{3}} = new end date, {{4}} = gym name
  membership_extended: {
    hi: {
      name: 'gym_membership_extended_hi',
      languageCode: 'hi',
      bodyParams: (ctx) => [
        ctx.name,
        String(ctx.days ?? 0),
        formatDate(ctx.newEndDate, 'hi'),
        ctx.gymName,
      ],
    },
    en: {
      name: 'gym_membership_extended_en',
      languageCode: 'en_US',
      bodyParams: (ctx) => [
        ctx.name,
        String(ctx.days ?? 0),
        formatDate(ctx.newEndDate, 'en'),
        ctx.gymName,
      ],
    },
  },
};

/** WhatsApp rejects newlines/tabs inside template parameters, so flatten them. */
function cleanParam(value: string): string {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildWhatsAppTemplate(
  kind: ApiMessageKind,
  lang: Lang,
  ctx: WhatsAppTemplateContext,
): WhatsAppTemplate {
  const def = WHATSAPP_TEMPLATES[kind][lang];
  return {
    name: def.name,
    languageCode: def.languageCode,
    params: def.bodyParams(ctx).map(cleanParam),
  };
}

/** Gym name shown in messages. Optional env override, defaults to "GymSathi". */
export function getGymName(): string {
  return process.env.GYM_NAME?.trim() || 'GymSathi';
}

/**
 * Meta AUTHENTICATION category template (with copy-code button) for WhatsApp OTP.
 * Only used when OTP_ENABLED="true".
 */
export const WHATSAPP_OTP_TEMPLATE: Record<Lang, { name: string; languageCode: string }> = {
  hi: {
    name: 'gym_otp_verification_hi',
    languageCode: 'hi',
  },
  en: {
    name: 'gym_otp_verification_en',
    languageCode: 'en_US',
  },
};

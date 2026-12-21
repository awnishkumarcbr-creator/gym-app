/**
 * Manual WhatsApp click-to-chat config and helpers (no Meta API required).
 * Always available regardless of WHATSAPP_MODE ("manual" | "api").
 * Uses the gym name from `gym_settings` (never hardcoded).
 */

import { diffDays, formatDate, formatINR } from '../date';
import { excludeInactiveMembers, pickCurrentMemberships } from '../members';
import type { Lang, MemberSummary, MessageKind, Person } from '../types';

export type ManualMessageContext = {
  name: string;
  gymName: string;
  plan?: string;
  endDate?: string;
  newEndDate?: string;
  date?: string;
  amount?: number;
  total?: number;
  paid?: number;
  due?: number;
  days?: number;
  receiptFooter?: string | null;
};

/**
 * Editable Hindi and English message texts for click-to-chat WhatsApp buttons.
 * Supported placeholders:
 *   {name}, {end_date}, {new_end_date}, {date}, {amount}, {total}, {paid}, {due}, {days}, {plan}, {gym_name}
 */
export const MANUAL_WHATSAPP_MESSAGES: Record<MessageKind, Record<Lang, string>> = {
  welcome: {
    en: 'Hi {name}, welcome to {gym_name}! Thank you for your inquiry. Feel free to visit us or reply here to book your free trial.',
    hi: 'नमस्ते {name}, {gym_name} में आपका स्वागत है! आपकी पूछताछ के लिए धन्यवाद। फ्री ट्रायल के लिए आज ही जिम आएँ या यहाँ मैसेज करें।',
  },
  trial_followup: {
    en: 'Hi {name}, we hope you enjoyed your trial at {gym_name}! Ready to join us as a member? Visit the front desk or reply here.',
    hi: 'नमस्ते {name}, आशा है आपको {gym_name} में ट्रायल पसंद आया होगा! सदस्य बनने के लिए आज ही रिसेप्शन पर मिलें या यहाँ रिप्लाई करें।',
  },
  expiry_5: {
    en: 'Hi {name}, your {plan} membership at {gym_name} ends in 5 days on {end_date}. Please renew on time to keep your workouts going!',
    hi: 'नमस्ते {name}, {gym_name} में आपकी {plan} सदस्यता 5 दिन बाद {end_date} को समाप्त हो रही है। कृपया समय पर रिन्यू कराएँ।',
  },
  expiry_2: {
    en: 'Hi {name}, reminder: your {plan} membership at {gym_name} ends in 2 days on {end_date}. Renew now to avoid interruption.',
    hi: 'नमस्ते {name}, रिमाइंडर: {gym_name} में आपकी {plan} सदस्यता 2 दिन बाद {end_date} को समाप्त हो रही है। कृपया जल्द रिन्यू कराएँ।',
  },
  expiry_1: {
    en: 'Hi {name}, final reminder: your {plan} membership at {gym_name} ends tomorrow ({end_date}). See you at the desk to renew!',
    hi: 'नमस्ते {name}, अंतिम रिमाइंडर: {gym_name} में आपकी {plan} सदस्यता कल ({end_date}) समाप्त हो रही है। रिन्यू के लिए रिसेप्शन पर मिलें।',
  },
  overdue: {
    en: 'Hi {name}, your {plan} membership at {gym_name} expired on {end_date}. Please renew your membership to continue training with us.',
    hi: 'नमस्ते {name}, {gym_name} में आपकी {plan} सदस्यता {end_date} को समाप्त हो चुकी है। ट्रेनिंग जारी रखने के लिए कृपया जल्द रिन्यू कराएँ।',
  },
  due_reminder: {
    en: 'Hi {name}, a gentle reminder that {due} is pending for your {plan} membership at {gym_name}. Please clear it at your convenience. Thank you!',
    hi: 'नमस्ते {name}, {gym_name} में आपकी {plan} सदस्यता के लिए {due} बकाया है। कृपया सुविधा अनुसार भुगतान करें। धन्यवाद!',
  },
  payment_received: {
    en: 'Hello {name}, we received {amount} on {date}. Total fee {total}, paid so far {paid}, balance due {due}. Thank you! - {gym_name}',
    hi: 'नमस्ते {name}, हमें {date} को {amount} प्राप्त हुए। कुल फीस {total}, अब तक जमा {paid}, शेष बकाया {due}। धन्यवाद! - {gym_name}',
  },
  membership_extended: {
    en: 'Hello {name}, your membership has been extended by {days} days. New end date: {new_end_date}. - {gym_name}',
    hi: 'नमस्ते {name}, आपकी सदस्यता {days} दिन बढ़ा दी गई है। नई समाप्ति तिथि: {new_end_date}। - {gym_name}',
  },
};

const PAYMENT_CLEARED_MESSAGES: Record<Lang, string> = {
  en: 'Hello {name}, we received {amount} on {date}. Total fee {total}, paid so far {paid}. Your full fee is now cleared! Thank you! - {gym_name}',
  hi: 'नमस्ते {name}, हमें {date} को {amount} प्राप्त हुए। कुल फीस {total}, अब तक जमा {paid}। आपकी पूरी फीस जमा हो चुकी है! धन्यवाद! - {gym_name}',
};

/** Keep digits only and ensure Indian country code 91. */
export function normalizeWhatsAppDigits(mobile: string): string {
  let digits = String(mobile ?? '').replace(/\D/g, '');
  digits = digits.replace(/^0+/, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  } else if (digits.length === 12 && digits.startsWith('91')) {
    return digits;
  }
  return digits;
}

/** Build a safe WhatsApp click-to-chat URL (`https://wa.me/...`). */
export function buildWhatsAppLink(mobile: string, text: string): string {
  const digits = normalizeWhatsAppDigits(mobile);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Fill placeholders in the configured Hindi/English message template. */
export function buildManualMessageText(
  kind: MessageKind,
  lang: Lang,
  ctx: ManualMessageContext,
): string {
  const isCleared = kind === 'payment_received' && (ctx.due ?? 0) <= 0.004;
  const template = isCleared
    ? PAYMENT_CLEARED_MESSAGES[lang]
    : MANUAL_WHATSAPP_MESSAGES[kind][lang];

  const values: Record<string, string> = {
    name: ctx.name,
    gym_name: ctx.gymName,
    plan: ctx.plan ?? '',
    end_date: ctx.endDate ? formatDate(ctx.endDate, lang) : '',
    new_end_date: ctx.newEndDate ? formatDate(ctx.newEndDate, lang) : '',
    date: ctx.date ? formatDate(ctx.date, lang) : '',
    amount: formatINR(ctx.amount ?? 0),
    total: formatINR(ctx.total ?? 0),
    paid: formatINR(ctx.paid ?? 0),
    due: formatINR(Math.max(0, ctx.due ?? 0)),
    days: String(ctx.days ?? 0),
  };

  let text = template.replace(
    /\{(name|gym_name|plan|end_date|new_end_date|date|amount|total|paid|due|days)\}/g,
    (_, k: string) => values[k] ?? '',
  );

  if (kind === 'payment_received' && ctx.receiptFooter?.trim()) {
    text = `${text}\n${ctx.receiptFooter.trim()}`;
  }

  return text;
}

/** Pick the most appropriate manual message kind for a member row. */
export function pickMemberWhatsAppKind(row: Pick<MemberSummary, 'days_left' | 'due'>): MessageKind {
  if (row.days_left < 0) return 'overdue';
  if (row.days_left <= 1) return 'expiry_1';
  if (row.days_left === 2) return 'expiry_2';
  if (row.days_left <= 5) return 'expiry_5';
  if (row.due > 0.004) return 'due_reminder';
  return 'welcome';
}

export function manualLogKey(
  personId: string,
  membershipId: number | null,
  kind: MessageKind,
): string {
  return `${personId}|${membershipId ?? 'null'}|${kind}`;
}

export type WhatsAppListItem = {
  person_id: string;
  membership_id: number | null;
  kind: MessageKind;
  name: string;
  mobile: string;
  language: Lang;
  plan_name?: string;
  end_date?: string;
  days_left?: number;
  overdue_days?: number;
  due?: number;
  message: string;
  link: string;
  opened_today: boolean;
};

export type DailyWhatsAppLists = {
  expiring: WhatsAppListItem[];
  overdue: WhatsAppListItem[];
  dues: WhatsAppListItem[];
  trials: WhatsAppListItem[];
};

/**
 * Build the 4 sections shown on /admin/whatsapp ("Today's WhatsApp list").
 * Excludes all inactive people.
 */
export function buildDailyWhatsAppLists(input: {
  summaries: MemberSummary[];
  people: Person[];
  today: string;
  openedKeys: Set<string>;
  gymName: string;
  gymNameHi?: string | null;
}): DailyWhatsAppLists {
  const { summaries, people, today, openedKeys, gymName, gymNameHi } = input;
  const nameForLang = (lang: Lang) => (lang === 'hi' && gymNameHi?.trim() ? gymNameHi.trim() : gymName);
  const activeSummaries = excludeInactiveMembers(summaries);
  const current = pickCurrentMemberships(activeSummaries);

  const expiring: WhatsAppListItem[] = [];
  const overdue: WhatsAppListItem[] = [];
  const dues: WhatsAppListItem[] = [];

  for (const row of current) {
    const daysLeft = diffDays(today, row.end_date);
    const localGymName = nameForLang(row.language);

    if (daysLeft >= 0 && daysLeft <= 5) {
      const kind: MessageKind = daysLeft <= 1 ? 'expiry_1' : daysLeft === 2 ? 'expiry_2' : 'expiry_5';
      const message = buildManualMessageText(kind, row.language, {
        name: row.person_name,
        gymName: localGymName,
        plan: row.plan_name,
        endDate: row.end_date,
        due: row.due,
      });
      expiring.push({
        person_id: row.person_id,
        membership_id: row.membership_id,
        kind,
        name: row.person_name,
        mobile: row.mobile,
        language: row.language,
        plan_name: row.plan_name,
        end_date: row.end_date,
        days_left: daysLeft,
        due: row.due,
        message,
        link: buildWhatsAppLink(row.mobile, message),
        opened_today: openedKeys.has(manualLogKey(row.person_id, row.membership_id, kind)),
      });
    } else if (daysLeft < 0) {
      const overdueDays = Math.abs(daysLeft);
      const message = buildManualMessageText('overdue', row.language, {
        name: row.person_name,
        gymName: localGymName,
        plan: row.plan_name,
        endDate: row.end_date,
        due: row.due,
      });
      overdue.push({
        person_id: row.person_id,
        membership_id: row.membership_id,
        kind: 'overdue',
        name: row.person_name,
        mobile: row.mobile,
        language: row.language,
        plan_name: row.plan_name,
        end_date: row.end_date,
        days_left: daysLeft,
        overdue_days: overdueDays,
        due: row.due,
        message,
        link: buildWhatsAppLink(row.mobile, message),
        opened_today: openedKeys.has(manualLogKey(row.person_id, row.membership_id, 'overdue')),
      });
    }

    if (row.due > 0.004) {
      const message = buildManualMessageText('due_reminder', row.language, {
        name: row.person_name,
        gymName: localGymName,
        plan: row.plan_name,
        endDate: row.end_date,
        due: row.due,
      });
      dues.push({
        person_id: row.person_id,
        membership_id: row.membership_id,
        kind: 'due_reminder',
        name: row.person_name,
        mobile: row.mobile,
        language: row.language,
        plan_name: row.plan_name,
        end_date: row.end_date,
        days_left: daysLeft,
        due: row.due,
        message,
        link: buildWhatsAppLink(row.mobile, message),
        opened_today: openedKeys.has(manualLogKey(row.person_id, row.membership_id, 'due_reminder')),
      });
    }
  }

  const peopleWithMembership = new Set(activeSummaries.map((r) => r.person_id));
  const trials: WhatsAppListItem[] = people
    .filter(
      (p) =>
        p.status === 'trial' &&
        p.trial_end !== null &&
        p.trial_end <= today &&
        !peopleWithMembership.has(p.id),
    )
    .sort((a, b) => (a.trial_end ?? '').localeCompare(b.trial_end ?? ''))
    .map((p) => {
      const message = buildManualMessageText('trial_followup', p.language, {
        name: p.name,
        gymName: nameForLang(p.language),
      });
      const daysLeft = diffDays(today, p.trial_end!);
      return {
        person_id: p.id,
        membership_id: null,
        kind: 'trial_followup' as const,
        name: p.name,
        mobile: p.mobile,
        language: p.language,
        end_date: p.trial_end!,
        days_left: daysLeft,
        overdue_days: daysLeft < 0 ? Math.abs(daysLeft) : 0,
        message,
        link: buildWhatsAppLink(p.mobile, message),
        opened_today: openedKeys.has(manualLogKey(p.id, null, 'trial_followup')),
      };
    });

  expiring.sort((a, b) => (a.days_left ?? 0) - (b.days_left ?? 0) || a.name.localeCompare(b.name));
  overdue.sort((a, b) => (b.overdue_days ?? 0) - (a.overdue_days ?? 0) || a.name.localeCompare(b.name));
  dues.sort((a, b) => (b.due ?? 0) - (a.due ?? 0) || a.name.localeCompare(b.name));

  return { expiring, overdue, dues, trials };
}

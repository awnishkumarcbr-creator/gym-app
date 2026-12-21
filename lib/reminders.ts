import 'server-only';

import { getDb, isUniqueViolation } from './db';
import { todayIST } from './date';
import { getWhatsAppMode, isDryRun, shouldRemindDues } from './env';
import { listMemberSummaries, listPeople, mapMessageLog } from './queries';
import { selectReminderCandidates } from './reminder-logic';
import { getGymSettings, resolveGymName } from './settings';
import { sendWhatsAppTemplate } from './whatsapp/client';
import { buildWhatsAppTemplate, type ApiMessageKind } from './whatsapp/config';
import type { Lang, MessageKind, Person, ReminderCandidate } from './types';

export type ReminderRunItem = {
  kind: ReminderCandidate['kind'];
  person_id: string;
  person_name: string;
  mobile: string;
  language: Lang;
  membership_id: number | null;
  template: string;
  params: string[];
  status: 'dry_run' | 'sent' | 'failed';
  error?: string;
};

export type ReminderRunReport = {
  today: string;
  dryRun: boolean;
  remindDues: boolean;
  total: number;
  sent: number;
  failed: number;
  items: ReminderRunItem[];
};

async function writeMessageLog(
  personId: string,
  membershipId: number | null,
  kind: MessageKind,
  status: 'sent' | 'failed',
): Promise<void> {
  const db = getDb();
  const { error } = await db.from('message_log').insert({
    person_id: personId,
    membership_id: membershipId,
    kind,
    status,
  });
  // Unique violation just means another concurrent run already logged it.
  if (error && !isUniqueViolation(error)) {
    console.error('[message_log insert failed]', error.message);
  }
}

/**
 * Send the welcome WhatsApp template when a new inquiry is created.
 * Respects DRY_RUN (when true, only logs to console and does NOT write to message_log).
 */
export async function sendWelcomeMessage(
  person: Pick<Person, 'id' | 'name' | 'mobile' | 'language'>,
  options: { dryRun?: boolean } = {},
): Promise<{ status: 'dry_run' | 'sent' | 'failed' | 'skipped_manual'; error?: string }> {
  if (getWhatsAppMode() !== 'api') {
    return { status: 'skipped_manual' };
  }
  const dryRun = options.dryRun ?? isDryRun();
  const settings = await getGymSettings();
  const template = buildWhatsAppTemplate('welcome', person.language, {
    name: person.name,
    gymName: resolveGymName(settings, person.language),
  });

  const result = await sendWhatsAppTemplate(person.mobile, template, { dryRun });

  if (dryRun) {
    return { status: 'dry_run' };
  }

  await writeMessageLog(person.id, null, 'welcome', result.status);
  return { status: result.status, error: result.error };
}

/**
 * Send transactional UTILITY template (payment_received / membership_extended)
 * when WHATSAPP_MODE="api". Always respects DRY_RUN and logs to message_log.
 */
export async function sendTransactionalApiMessage(input: {
  kind: Extract<ApiMessageKind, 'payment_received' | 'membership_extended'>;
  personId: string;
  membershipId: number;
  mobile: string;
  language: Lang;
  context: {
    name: string;
    date?: string;
    amount?: number;
    total?: number;
    paid?: number;
    due?: number;
    days?: number;
    newEndDate?: string;
  };
}): Promise<{ status: 'dry_run' | 'sent' | 'failed' | 'skipped_manual'; error?: string }> {
  if (getWhatsAppMode() !== 'api') {
    return { status: 'skipped_manual' };
  }
  const dryRun = isDryRun();
  const settings = await getGymSettings();
  const template = buildWhatsAppTemplate(input.kind, input.language, {
    ...input.context,
    gymName: resolveGymName(settings, input.language),
  });

  const result = await sendWhatsAppTemplate(input.mobile, template, { dryRun });
  if (dryRun) {
    return { status: 'dry_run' };
  }

  await writeMessageLog(input.personId, input.membershipId, input.kind, result.status);
  return { status: result.status, error: result.error };
}

/**
 * Select and (unless dryRun is true) send today's reminders.
 * During DRY_RUN, nothing is sent to Meta and nothing is written to `message_log`,
 * so real sends are never blocked once Meta templates are approved.
 */
export async function runDailyReminders(
  options: { dryRun?: boolean; today?: string; remindDues?: boolean } = {},
): Promise<ReminderRunReport> {
  const dryRun = options.dryRun ?? isDryRun();
  const today = options.today ?? todayIST();
  const remindDues = options.remindDues ?? shouldRemindDues();
  const settings = await getGymSettings();

  const db = getDb();
  const [summaries, people, logResult] = await Promise.all([
    listMemberSummaries(today),
    listPeople(),
    db
      .from('message_log')
      .select('id, person_id, membership_id, kind, sent_at, status')
      .in('status', ['sent', 'failed']),
  ]);

  if (logResult.error) {
    throw new Error(`Failed to load message_log: ${logResult.error.message}`);
  }

  const logs = (logResult.data ?? []).map((row) =>
    mapMessageLog(row as Record<string, unknown>),
  );

  const candidates = selectReminderCandidates({
    summaries,
    people,
    logs,
    today,
    remindDues,
  });

  const items: ReminderRunItem[] = [];
  let sent = 0;
  let failed = 0;

  for (const candidate of candidates) {
    const template = buildWhatsAppTemplate(candidate.kind, candidate.language, {
      name: candidate.person_name,
      gymName: resolveGymName(settings, candidate.language),
      planName: candidate.plan_name,
      endDate: candidate.end_date,
      due: candidate.due,
    });

    const result = await sendWhatsAppTemplate(candidate.mobile, template, { dryRun });

    if (dryRun) {
      items.push({
        kind: candidate.kind,
        person_id: candidate.person_id,
        person_name: candidate.person_name,
        mobile: candidate.mobile,
        language: candidate.language,
        membership_id: candidate.membership_id,
        template: template.name,
        params: template.params,
        status: 'dry_run',
      });
      continue;
    }

    await writeMessageLog(
      candidate.person_id,
      candidate.membership_id,
      candidate.kind,
      result.status,
    );

    if (result.ok) sent += 1;
    else failed += 1;

    items.push({
      kind: candidate.kind,
      person_id: candidate.person_id,
      person_name: candidate.person_name,
      mobile: candidate.mobile,
      language: candidate.language,
      membership_id: candidate.membership_id,
      template: template.name,
      params: template.params,
      status: result.status,
      error: result.error,
    });
  }

  return {
    today,
    dryRun,
    remindDues,
    total: items.length,
    sent,
    failed,
    items,
  };
}

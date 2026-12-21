import { WhatsAppListView } from '@/components/WhatsAppListView';
import { todayIST } from '@/lib/date';
import { getWhatsAppMode } from '@/lib/env';
import { listManualOpenedTodayKeys, listMemberSummaries, listPeople } from '@/lib/queries';
import { getGymSettings } from '@/lib/settings';
import { buildDailyWhatsAppLists } from '@/lib/whatsapp/manual';

export const dynamic = 'force-dynamic';

export default async function AdminWhatsAppPage() {
  const today = todayIST();
  const [summaries, people, openedKeys, settings] = await Promise.all([
    listMemberSummaries(today),
    listPeople(),
    listManualOpenedTodayKeys(today),
    getGymSettings(),
  ]);

  const lists = buildDailyWhatsAppLists({
    summaries,
    people,
    today,
    openedKeys: new Set(openedKeys),
    gymName: settings.gym_name,
    gymNameHi: settings.gym_name_hi,
  });

  return <WhatsAppListView lists={lists} whatsappMode={getWhatsAppMode()} />;
}

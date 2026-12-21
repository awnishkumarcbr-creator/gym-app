import { DashboardView } from '@/components/DashboardView';
import { todayIST } from '@/lib/date';
import { getWhatsAppMode } from '@/lib/env';
import { computeDashboard, pickOverdueMembers } from '@/lib/members';
import { getCollectionTotals, listMemberSummaries, listPeople, listPlans } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const today = todayIST();
  const [summaries, people, plans, collections] = await Promise.all([
    listMemberSummaries(today),
    listPeople(),
    listPlans(),
    getCollectionTotals(today).catch(() => ({ todayTotal: 0, monthTotal: 0 })),
  ]);
  const stats = computeDashboard(summaries, people, today);
  const overdueMembers = pickOverdueMembers(summaries);

  return (
    <DashboardView
      stats={stats}
      allSummaries={summaries}
      overdueMembers={overdueMembers}
      plans={plans}
      today={today}
      todayCollection={collections.todayTotal}
      monthCollection={collections.monthTotal}
      whatsappMode={getWhatsAppMode()}
    />
  );
}

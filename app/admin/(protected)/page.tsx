import { DashboardView } from '@/components/DashboardView';
import { todayIST } from '@/lib/date';
import { computeDashboard } from '@/lib/members';
import { listMemberSummaries, listPeople } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const today = todayIST();
  const [summaries, people] = await Promise.all([
    listMemberSummaries(today),
    listPeople(),
  ]);
  const stats = computeDashboard(summaries, people, today);

  return <DashboardView stats={stats} today={today} />;
}

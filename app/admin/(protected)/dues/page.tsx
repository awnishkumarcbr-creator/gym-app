import { DuesView } from '@/components/DuesView';
import { todayIST } from '@/lib/date';
import { listMemberSummaries } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminDuesPage() {
  const today = todayIST();
  const summaries = await listMemberSummaries(today);
  return <DuesView allSummaries={summaries} today={today} />;
}

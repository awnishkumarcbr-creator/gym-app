import { MembersManager } from '@/components/MembersManager';
import { todayIST } from '@/lib/date';
import { pickCurrentMemberships } from '@/lib/members';
import { listInactivePeople, listMemberSummaries, listPlans } from '@/lib/queries';
import type { MemberFilter } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_FILTERS = new Set<MemberFilter>([
  'all',
  'expiring',
  'overdue',
  'overdue30',
  'dues',
  'expired',
  'inactive',
]);

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const params = await searchParams;
  const rawFilter = (params.filter || 'all') as MemberFilter;
  const initialFilter: MemberFilter = VALID_FILTERS.has(rawFilter) ? rawFilter : 'all';

  const today = todayIST();
  const [summaries, inactivePeople, plans] = await Promise.all([
    listMemberSummaries(today),
    listInactivePeople(),
    listPlans(),
  ]);
  const current = pickCurrentMemberships(summaries);

  return (
    <MembersManager
      members={current}
      allSummaries={summaries}
      inactivePeople={inactivePeople}
      plans={plans}
      today={today}
      initialFilter={initialFilter}
    />
  );
}

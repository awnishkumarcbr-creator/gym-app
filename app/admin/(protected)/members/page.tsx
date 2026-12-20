import { MembersManager } from '@/components/MembersManager';
import { todayIST } from '@/lib/date';
import { pickCurrentMemberships } from '@/lib/members';
import { listMemberSummaries } from '@/lib/queries';
import type { MemberFilter } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_FILTERS = new Set<MemberFilter>(['all', 'expiring', 'dues', 'expired']);

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const params = await searchParams;
  const rawFilter = (params.filter || 'all') as MemberFilter;
  const initialFilter: MemberFilter = VALID_FILTERS.has(rawFilter) ? rawFilter : 'all';

  const today = todayIST();
  const summaries = await listMemberSummaries(today);
  const current = pickCurrentMemberships(summaries);

  return <MembersManager members={current} initialFilter={initialFilter} />;
}

import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { toCsv } from '@/lib/csv';
import { todayIST } from '@/lib/date';
import { filterMembers, pickCurrentMemberships, searchMembers } from '@/lib/members';
import { listMemberSummaries } from '@/lib/queries';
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

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawFilter = (searchParams.get('filter') || 'all') as MemberFilter;
  const filter: MemberFilter = VALID_FILTERS.has(rawFilter) ? rawFilter : 'all';
  const query = searchParams.get('q') || '';

  const today = todayIST();
  const summaries = await listMemberSummaries(today);
  const current = pickCurrentMemberships(summaries);
  const rows = searchMembers(filterMembers(current, filter), query);

  const headers = [
    'member_code',
    'name',
    'mobile',
    'status',
    'verified',
    'language',
    'plan',
    'start_date',
    'end_date',
    'total_fee',
    'paid',
    'due',
    'days_left',
    'overdue_days',
  ];

  const csv = toCsv(
    headers,
    rows.map((r) => [
      r.member_code,
      r.person_name,
      r.mobile,
      r.person_status,
      r.mobile_verified ? 'yes' : 'no',
      r.language,
      r.plan_name,
      r.start_date,
      r.end_date,
      r.total_fee,
      r.paid,
      r.due,
      r.days_left,
      r.overdue_days,
    ]),
  );

  const filename = `members-${filter}-${today}.csv`;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}

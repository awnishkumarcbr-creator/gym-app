import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { toCsv } from '@/lib/csv';
import { isValidDateString, todayIST } from '@/lib/date';
import { listCollectionPayments } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const today = todayIST();
  const monthStart = `${today.slice(0, 7)}-01`;
  const rawFrom = searchParams.get('from') || monthStart;
  const rawTo = searchParams.get('to') || today;

  const from = isValidDateString(rawFrom) ? rawFrom : monthStart;
  const to = isValidDateString(rawTo) ? rawTo : today;
  const [safeFrom, safeTo] = from <= to ? [from, to] : [to, from];

  const rows = await listCollectionPayments(safeFrom, safeTo);
  const csv = toCsv(
    ['paid_on', 'member_code', 'member_name', 'membership_id', 'amount', 'mode', 'note'],
    rows.map((r) => [
      r.paid_on,
      r.member_code,
      r.person_name,
      r.membership_id,
      r.amount,
      r.mode.toUpperCase(),
      r.note ?? '',
    ]),
  );

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="collections-${safeFrom}-to-${safeTo}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}

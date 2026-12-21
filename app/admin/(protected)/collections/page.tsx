import { CollectionsView } from '@/components/CollectionsView';
import { isValidDateString, todayIST } from '@/lib/date';
import { listCollectionPayments } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminCollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const today = todayIST();
  const monthStart = `${today.slice(0, 7)}-01`;
  const rawFrom = params.from || monthStart;
  const rawTo = params.to || today;

  const from = isValidDateString(rawFrom) ? rawFrom : monthStart;
  const to = isValidDateString(rawTo) ? rawTo : today;
  const [safeFrom, safeTo] = from <= to ? [from, to] : [to, from];

  const rows = await listCollectionPayments(safeFrom, safeTo);
  return <CollectionsView rows={rows} from={safeFrom} to={safeTo} today={today} />;
}

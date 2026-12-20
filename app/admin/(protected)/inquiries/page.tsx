import { InquiriesManager } from '@/components/InquiriesManager';
import { todayIST } from '@/lib/date';
import { listInquiriesAndTrials, listPlans } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminInquiriesPage() {
  const today = todayIST();
  const [people, plans] = await Promise.all([
    listInquiriesAndTrials(),
    listPlans(),
  ]);

  return <InquiriesManager initialPeople={people} plans={plans} today={today} />;
}

import { PlansManager } from '@/components/PlansManager';
import { listPlans } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminPlansPage() {
  const plans = await listPlans();
  return <PlansManager plans={plans} />;
}

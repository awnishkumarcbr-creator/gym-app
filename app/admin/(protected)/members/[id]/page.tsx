import { MemberDetailView } from '@/components/MemberDetailView';
import { notFound } from 'next/navigation';
import { todayIST } from '@/lib/date';
import { getMemberDetail, listPlans } from '@/lib/queries';
import { isUuid } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export default async function AdminMemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const today = todayIST();
  const [detail, plans] = await Promise.all([getMemberDetail(id), listPlans()]);
  if (!detail) {
    notFound();
  }

  return (
    <MemberDetailView
      person={detail.person}
      memberships={detail.memberships}
      payments={detail.payments}
      extensions={detail.extensions}
      personChanges={detail.personChanges}
      messageLogs={detail.messageLogs}
      plans={plans}
      today={today}
    />
  );
}

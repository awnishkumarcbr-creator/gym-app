import type { ReactNode } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireAdminPage();
  return <AdminShell adminEmail={session.email}>{children}</AdminShell>;
}

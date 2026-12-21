import { AdminUsersView } from '@/components/AdminUsersView';
import { requireSuperAdminPage } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { AdminUser } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const session = await requireSuperAdminPage();
  const db = getDb();
  const { data } = await db
    .from('admins')
    .select('id, email, role, is_active, must_change_password, last_login_at, created_at')
    .order('created_at', { ascending: true });

  const users = (data ?? []) as AdminUser[];
  return <AdminUsersView users={users} currentAdminId={session.sub} />;
}

import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/LoginForm';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect('/admin');
  }
  return <LoginForm />;
}

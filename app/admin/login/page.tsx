import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/LoginForm';
import { getAdminSession } from '@/lib/auth';
import { isForgotPasswordEnabled } from '@/lib/email';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect(session.must_change_password ? '/admin/account' : '/admin');
  }
  return <LoginForm forgotPasswordEnabled={isForgotPasswordEnabled()} />;
}

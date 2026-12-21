import { redirect } from 'next/navigation';
import { ForgotPasswordForm } from '@/components/ForgotPasswordForm';
import { isForgotPasswordEnabled } from '@/lib/email';

export const dynamic = 'force-dynamic';

export default function AdminForgotPage() {
  if (!isForgotPasswordEnabled()) {
    redirect('/admin/login');
  }
  return <ForgotPasswordForm />;
}

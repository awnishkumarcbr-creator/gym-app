import { ResetPasswordForm } from '@/components/ResetPasswordForm';
import { getDb } from '@/lib/db';
import { hashResetToken } from '@/lib/password-reset';

export const dynamic = 'force-dynamic';

export default async function AdminResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = (params.token || '').trim();
  let tokenValid = false;

  if (token) {
    try {
      const db = getDb();
      const { data } = await db
        .from('admin_password_resets')
        .select('id, expires_at, used')
        .eq('token_hash', hashResetToken(token))
        .maybeSingle();

      if (data && !data.used && String(data.expires_at) > new Date().toISOString()) {
        tokenValid = true;
      }
    } catch {
      tokenValid = false;
    }
  }

  return <ResetPasswordForm token={token} tokenValid={tokenValid} />;
}

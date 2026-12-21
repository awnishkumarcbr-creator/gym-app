import { NextResponse } from 'next/server';
import { hashPassword, requireSuperAdminApi } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generateTempPassword } from '@/lib/password-reset';
import { parsePositiveInt } from '@/lib/validation';
import type { AdminRole } from '@/lib/types';

/**
 * Super-admin endpoint to:
 *  - disable / enable an admin (`is_active: boolean`)
 *  - change role (`role: 'super_admin' | 'admin'`)
 *  - reset password (`action: 'reset_password'` -> returns one-time temp_password, never logged)
 *
 * Strictly protects the last active super_admin from disabling or demotion.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireSuperAdminApi();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const adminId = parsePositiveInt(id);
  if (adminId === null) {
    return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
  }

  let body: { action?: unknown; is_active?: unknown; role?: unknown };
  try {
    body = (await request.json()) as { action?: unknown; is_active?: unknown; role?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const db = getDb();
  const { data: target, error: findErr } = await db
    .from('admins')
    .select('id, email, role, is_active, session_version')
    .eq('id', adminId)
    .maybeSingle();

  if (findErr) {
    console.error('[PATCH /api/admin/users/[id] lookup]', findErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
  if (!target) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  // Action 1: Reset another admin's password with a random one-time temporary password.
  if (body.action === 'reset_password') {
    const tempPassword = generateTempPassword(14);
    const passwordHash = await hashPassword(tempPassword);
    const nextVersion = Number(target.session_version ?? 1) + 1;

    const { error: updErr } = await db
      .from('admins')
      .update({
        password_hash: passwordHash,
        must_change_password: true,
        session_version: nextVersion,
        password_changed_at: new Date().toISOString(),
      })
      .eq('id', adminId);

    if (updErr) {
      console.error('[PATCH /api/admin/users/[id] reset]', updErr.message);
      return NextResponse.json({ error: 'server_error' }, { status: 500 });
    }

    // Return temporary password ONCE in the response; never log it.
    return NextResponse.json({ ok: true, temp_password: tempPassword });
  }

  // Action 2: Update is_active and/or role — guard the last active super_admin.
  const nextActive =
    typeof body.is_active === 'boolean' ? body.is_active : Boolean(target.is_active);
  const nextRole: AdminRole =
    body.role === 'super_admin' || body.role === 'admin'
      ? body.role
      : (target.role as AdminRole);

  const removingSuperAdmin =
    target.role === 'super_admin' &&
    target.is_active === true &&
    (!nextActive || nextRole !== 'super_admin');

  if (removingSuperAdmin) {
    const { count, error: countErr } = await db
      .from('admins')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'super_admin')
      .eq('is_active', true);

    if (countErr) {
      console.error('[PATCH /api/admin/users/[id] count]', countErr.message);
      return NextResponse.json({ error: 'server_error' }, { status: 500 });
    }
    if ((count ?? 0) <= 1) {
      return NextResponse.json({ error: 'last_super_admin' }, { status: 400 });
    }
  }

  const updateData: Record<string, unknown> = {
    is_active: nextActive,
    role: nextRole,
  };
  // Invalidate existing sessions immediately if disabled.
  if (!nextActive && target.is_active) {
    updateData.session_version = Number(target.session_version ?? 1) + 1;
  }

  const { data: updated, error: updErr } = await db
    .from('admins')
    .update(updateData)
    .eq('id', adminId)
    .select('id, email, role, is_active, must_change_password, last_login_at, created_at')
    .single();

  if (updErr) {
    console.error('[PATCH /api/admin/users/[id] update]', updErr.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, user: updated });
}

/**
 * Reset an existing admin's password from the terminal (recovery tool).
 * Bumps session_version so all existing browser sessions are signed out.
 * Never logs or prints the password.
 *
 * Usage:
 *   npm run reset-admin-password
 */

import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { createScriptDb } from './script-helpers';

const BCRYPT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 10;

async function main() {
  const db = createScriptDb();
  const rl = createInterface({ input: stdin, output: stdout });

  let email = '';
  let newPassword = '';
  try {
    email = (await rl.question('Admin email: ')).trim().toLowerCase();
    newPassword = await rl.question(`New password (min ${MIN_PASSWORD_LENGTH} chars): `);
  } finally {
    rl.close();
  }

  if (!email || !email.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }

  const { data: admin, error: findErr } = await db
    .from('admins')
    .select('id, email, session_version')
    .eq('email', email)
    .maybeSingle();

  if (findErr) {
    throw new Error(`Database error: ${findErr.message}`);
  }
  if (!admin) {
    throw new Error(`No admin account found for ${email}.`);
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const nextVersion = Number(admin.session_version ?? 1) + 1;

  const { error: updateErr } = await db
    .from('admins')
    .update({
      password_hash: passwordHash,
      session_version: nextVersion,
      password_changed_at: new Date().toISOString(),
    })
    .eq('id', admin.id);

  if (updateErr) {
    throw new Error(`Failed to update password: ${updateErr.message}`);
  }

  console.log(`Password reset successfully for ${email}. All previous sessions signed out.`);
}

main().catch((err) => {
  console.error('Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});

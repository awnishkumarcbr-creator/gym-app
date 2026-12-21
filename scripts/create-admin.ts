/**
 * Create (or update password for) an admin account in the `admins` table.
 *
 * Usage:
 *   npm run create-admin
 *   ADMIN_EMAIL=owner@mygym.in ADMIN_PASSWORD=strong-pass npm run create-admin
 *   npm run create-admin -- --email owner@mygym.in --password strong-pass
 */

import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { createScriptDb } from './script-helpers';

const BCRYPT_ROUNDS = 12;

function getArg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index !== -1 && process.argv[index + 1]) {
    return process.argv[index + 1].trim();
  }
  return undefined;
}

async function main() {
  const db = createScriptDb();

  let email = (getArg('--email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  let password = getArg('--password') || process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    const rl = createInterface({ input: stdin, output: stdout });
    try {
      if (!email) {
        email = (await rl.question('Admin email: ')).trim().toLowerCase();
      }
      if (!password) {
        password = await rl.question('Admin password (min 8 chars): ');
      }
    } finally {
      rl.close();
    }
  }

  if (!email || !email.includes('@')) {
    throw new Error('Please provide a valid email address.');
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const { data, error } = await db
    .from('admins')
    .upsert(
      { email, password_hash: passwordHash, role: 'super_admin', is_active: true },
      { onConflict: 'email' },
    )
    .select('id, email, created_at')
    .single();

  if (error) {
    throw new Error(`Failed to save admin: ${error.message}`);
  }

  console.log(`Admin ready: ${data.email} (id=${data.id})`);
}

main().catch((err) => {
  console.error('Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});

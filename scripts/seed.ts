/**
 * Load idempotent local test data into Supabase Postgres.
 * Safe to re-run: checks existing plan names and mobile numbers before inserting.
 *
 * Usage:
 *   npm run seed
 */

import { addDays, todayIST } from '../lib/date';
import { createScriptDb } from './script-helpers';

const SEED_PLANS = [
  { name: 'Monthly', months: 1, fee: 1200 },
  { name: 'Quarterly', months: 3, fee: 3200 },
  { name: 'Half-Yearly', months: 6, fee: 5800 },
  { name: 'Annual', months: 12, fee: 10500 },
];

async function main() {
  const db = createScriptDb();
  const today = todayIST();

  // 1. Ensure plans exist.
  const planIds = new Map<string, number>();
  for (const plan of SEED_PLANS) {
    const { data: existing } = await db
      .from('plans')
      .select('id, name')
      .eq('name', plan.name)
      .maybeSingle();

    if (existing) {
      planIds.set(plan.name, Number(existing.id));
      continue;
    }

    const { data, error } = await db
      .from('plans')
      .insert(plan)
      .select('id, name')
      .single();

    if (error) throw new Error(`Seed plan "${plan.name}" failed: ${error.message}`);
    planIds.set(plan.name, Number(data.id));
  }

  const ensurePerson = async (person: {
    name: string;
    mobile: string;
    dob: string;
    address: string;
    status: 'inquiry' | 'trial' | 'member' | 'expired';
    language: 'hi' | 'en';
    aadhaar_last4?: string | null;
    trial_start?: string | null;
    trial_end?: string | null;
  }): Promise<{ id: string; created: boolean }> => {
    const { data: existing } = await db
      .from('people')
      .select('id')
      .eq('mobile', person.mobile)
      .maybeSingle();
    if (existing) return { id: String(existing.id), created: false };

    const { data, error } = await db
      .from('people')
      .insert({
        ...person,
        aadhaar_last4: person.aadhaar_last4 ?? null,
        trial_start: person.trial_start ?? null,
        trial_end: person.trial_end ?? null,
        consent: true,
      })
      .select('id')
      .single();

    if (error) throw new Error(`Seed person "${person.name}" failed: ${error.message}`);
    return { id: String(data.id), created: true };
  };

  // 2. Inquiries.
  await ensurePerson({
    name: 'Rohan Verma',
    mobile: '+919810000001',
    dob: '1998-04-12',
    address: '14 Civil Lines, Jaipur',
    status: 'inquiry',
    language: 'hi',
  });
  await ensurePerson({
    name: 'Priya Nair',
    mobile: '+919810000002',
    dob: '1996-09-23',
    address: '88 Koramangala 4th Block, Bengaluru',
    status: 'inquiry',
    language: 'en',
  });

  // 3. Active trial (ends in 2 days) and ended trial (triggers trial_followup reminder).
  await ensurePerson({
    name: 'Karan Mehta',
    mobile: '+919810000003',
    dob: '2000-01-15',
    address: '5 Model Town, Ludhiana',
    status: 'trial',
    language: 'hi',
    trial_start: today,
    trial_end: addDays(today, 2),
  });
  await ensurePerson({
    name: 'Sneha Patil',
    mobile: '+919810000004',
    dob: '1997-11-02',
    address: '21 Baner Road, Pune',
    status: 'trial',
    language: 'en',
    trial_start: addDays(today, -3),
    trial_end: addDays(today, -1),
  });

  // 4. Members covering: expiring in 5d, expiring in 2d, dues, expired.
  const memberSpecs = [
    {
      name: 'Amit Sharma',
      mobile: '+919810000005',
      dob: '1994-06-18',
      address: '12 MG Road, Indore',
      language: 'hi' as const,
      aadhaar_last4: '4321',
      planName: 'Monthly',
      startDate: addDays(today, -25), // ends ~5 days from now
      totalFee: 1200,
      firstPayment: 1200,
      mode: 'upi',
    },
    {
      name: 'Neha Gupta',
      mobile: '+919810000006',
      dob: '1995-02-28',
      address: '44 Gomti Nagar, Lucknow',
      language: 'en' as const,
      planName: 'Monthly',
      startDate: addDays(today, -28), // ends ~2 days from now
      totalFee: 1200,
      firstPayment: 700,
      mode: 'cash',
    },
    {
      name: 'Vikram Singh',
      mobile: '+919810000007',
      dob: '1991-08-10',
      address: '90 Sector 18, Noida',
      language: 'hi' as const,
      planName: 'Quarterly',
      startDate: addDays(today, -10),
      totalFee: 3200,
      firstPayment: 2000,
      mode: 'card',
    },
    {
      name: 'Deepak Joshi',
      mobile: '+919810000008',
      dob: '1992-12-05',
      address: '7 Shivaji Nagar, Nagpur',
      language: 'en' as const,
      planName: 'Monthly',
      startDate: addDays(today, -40), // already expired
      totalFee: 1200,
      firstPayment: 1200,
      mode: 'upi',
    },
  ];

  for (const spec of memberSpecs) {
    const { id, created } = await ensurePerson({
      name: spec.name,
      mobile: spec.mobile,
      dob: spec.dob,
      address: spec.address,
      status: 'inquiry',
      language: spec.language,
      aadhaar_last4: spec.aadhaar_last4,
    });
    if (!created) continue;

    const planId = planIds.get(spec.planName);
    if (!planId) throw new Error(`Missing plan id for ${spec.planName}`);

    const { error } = await db.rpc('make_member', {
      person_id: id,
      plan_id: planId,
      start_date: spec.startDate,
      total_fee: spec.totalFee,
      first_payment: spec.firstPayment,
      mode: spec.mode,
    });
    if (error) throw new Error(`Seed make_member failed for ${spec.name}: ${error.message}`);
  }

  console.log('Seed data ready! (Plans, 2 inquiries, 2 trials, 4 members)');
}

main().catch((err) => {
  console.error('Seed error:', err instanceof Error ? err.message : err);
  process.exit(1);
});

/**
 * Import an existing member list from CSV or Excel (.xlsx) into
 * `plans`, `people`, `memberships`, and `payments`.
 *
 * Update COLUMN_MAP below once you have your exact spreadsheet headers.
 * Always test first with --dry-run!
 *
 * Usage:
 *   npm run import-members -- ./data/members.xlsx --dry-run
 *   npm run import-members -- ./data/members.csv
 */

import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import ExcelJS from 'exceljs';
import { parseCsv } from '../lib/csv';
import { addMonthsClamped, isValidDateString, todayIST } from '../lib/date';
import { normalizeMobile, parseMoney, parsePositiveInt } from '../lib/validation';
import type { Lang, PaymentMode } from '../lib/types';
import { createScriptDb } from './script-helpers';

/**
 * Map your spreadsheet column headers (case-insensitive) to app fields.
 * Edit these header names to match your Excel/CSV file when ready.
 */
const COLUMN_MAP = {
  name: ['name', 'full name', 'member name'],
  mobile: ['mobile', 'phone', 'whatsapp', 'contact'],
  dob: ['dob', 'date of birth', 'birth date'],
  address: ['address', 'city'],
  language: ['language', 'lang'],
  aadhaar_last4: ['aadhaar_last4', 'aadhaar last 4', 'aadhaar'],
  plan_name: ['plan', 'plan name', 'membership'],
  plan_months: ['months', 'duration', 'plan months'],
  start_date: ['start_date', 'start date', 'joining date', 'join date'],
  end_date: ['end_date', 'end date', 'expiry date'],
  total_fee: ['total_fee', 'total fee', 'fee', 'fees'],
  paid: ['paid', 'amount paid', 'first payment'],
  paid_on: ['paid_on', 'payment date'],
  mode: ['mode', 'payment mode'],
} as const;

type FieldKey = keyof typeof COLUMN_MAP;
type ParsedRow = Record<string, string>;

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findColumn(row: ParsedRow, field: FieldKey): string {
  const candidates = COLUMN_MAP[field];
  for (const key of candidates) {
    const val = row[key];
    if (val !== undefined && val !== '') return val.trim();
  }
  return '';
}

function parseFlexibleDate(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (isValidDateString(v)) return v;
  // Support DD/MM/YYYY or DD-MM-YYYY (common in India)
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(v);
  if (dmy) {
    const iso = `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    if (isValidDateString(iso)) return iso;
  }
  return null;
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') {
    if ('text' in value && typeof value.text === 'string') return value.text;
    if ('result' in value && value.result !== undefined) return String(value.result);
    return '';
  }
  return String(value);
}

async function readRows(filePath: string): Promise<ParsedRow[]> {
  const ext = extname(filePath).toLowerCase();

  if (ext === '.csv') {
    const content = readFileSync(filePath, 'utf8');
    const matrix = parseCsv(content);
    if (matrix.length < 2) return [];
    const headers = matrix[0].map(normalizeHeader);
    return matrix.slice(1).map((cells) => {
      const obj: ParsedRow = {};
      headers.forEach((h, i) => {
        obj[h] = (cells[i] ?? '').trim();
      });
      return obj;
    });
  }

  if (ext === '.xlsx') {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const sheet = workbook.worksheets[0];
    if (!sheet) return [];

    const headers: string[] = [];
    const rows: ParsedRow[] = [];

    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      const values = row.values as ExcelJS.CellValue[];
      if (rowNumber === 1) {
        for (let i = 1; i < values.length; i += 1) {
          headers[i] = normalizeHeader(cellToString(values[i]));
        }
        return;
      }
      const obj: ParsedRow = {};
      let hasData = false;
      for (let i = 1; i < headers.length; i += 1) {
        if (!headers[i]) continue;
        const text = cellToString(values[i]).trim();
        if (text) hasData = true;
        obj[headers[i]] = text;
      }
      if (hasData) rows.push(obj);
    });

    return rows;
  }

  throw new Error(`Unsupported file format "${ext}". Use .csv or .xlsx.`);
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const fileArg = args.find((a) => !a.startsWith('--'));

  if (!fileArg) {
    console.error('Usage: npm run import-members -- <path-to-csv-or-xlsx> [--dry-run]');
    process.exit(1);
  }

  const fullPath = resolve(process.cwd(), fileArg);
  const rows = await readRows(fullPath);
  console.log(`Found ${rows.length} row(s) in ${fullPath}${dryRun ? ' [DRY RUN]' : ''}`);

  const db = dryRun ? null : createScriptDb();
  const planCache = new Map<string, number>();

  if (db) {
    const { data: existingPlans } = await db.from('plans').select('id, name');
    for (const p of existingPlans ?? []) {
      planCache.set(String(p.name).trim().toLowerCase(), Number(p.id));
    }
  }

  let imported = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < rows.length; i += 1) {
    const rowNum = i + 2;
    const row = rows[i];

    const name = findColumn(row, 'name');
    const mobile = normalizeMobile(findColumn(row, 'mobile'));
    if (!name || name.length < 2 || !mobile) {
      console.warn(`Row ${rowNum}: skipped (invalid name or mobile)`);
      failed += 1;
      continue;
    }

    const dobRaw = findColumn(row, 'dob');
    const dob = dobRaw ? parseFlexibleDate(dobRaw) : null;
    const addressRaw = findColumn(row, 'address');
    const address = addressRaw && addressRaw.length >= 5 ? addressRaw.slice(0, 300) : null;

    const langRaw = findColumn(row, 'language').toLowerCase();
    const language: Lang = langRaw === 'hi' || langRaw === 'hindi' ? 'hi' : 'en';

    // Privacy guard: only accept exactly 4 digits, never store a full 12-digit Aadhaar.
    const aadhaarRaw = findColumn(row, 'aadhaar_last4').replace(/\D/g, '');
    const aadhaarLast4 = /^\d{4}$/.test(aadhaarRaw) ? aadhaarRaw : null;

    const planName = findColumn(row, 'plan_name');
    const planMonths = parsePositiveInt(findColumn(row, 'plan_months'), 120) ?? 1;
    const startDate = parseFlexibleDate(findColumn(row, 'start_date'));
    const endDateRaw = parseFlexibleDate(findColumn(row, 'end_date'));
    const totalFee = parseMoney(findColumn(row, 'total_fee'));
    const paidAmount = parseMoney(findColumn(row, 'paid')) ?? 0;
    const paidOn = parseFlexibleDate(findColumn(row, 'paid_on')) ?? startDate ?? todayIST();
    const modeRaw = findColumn(row, 'mode').toLowerCase();
    const mode: PaymentMode =
      modeRaw === 'upi' || modeRaw === 'card' || modeRaw === 'cash' ? modeRaw : 'cash';

    if (dryRun) {
      console.log(
        `[DRY RUN] Row ${rowNum}: ${name} (${mobile}) | plan=${planName || 'none'} | start=${startDate ?? '-'} | fee=${totalFee ?? '-'} | paid=${paidAmount}`,
      );
      imported += 1;
      continue;
    }

    try {
      const { data: existingPerson } = await db!
        .from('people')
        .select('id')
        .eq('mobile', mobile)
        .maybeSingle();

      if (existingPerson) {
        console.log(`Row ${rowNum}: skipped duplicate mobile ${mobile}`);
        skipped += 1;
        continue;
      }

      const { data: person, error: personErr } = await db!
        .from('people')
        .insert({
          name,
          mobile,
          dob,
          address,
          language,
          aadhaar_last4: aadhaarLast4,
          consent: true,
          status: planName && startDate && totalFee !== null ? 'member' : 'inquiry',
        })
        .select('id')
        .single();

      if (personErr) throw new Error(personErr.message);

      if (planName && startDate && totalFee !== null) {
        const planKey = planName.toLowerCase();
        let planId = planCache.get(planKey);
        if (!planId) {
          const { data: newPlan, error: planErr } = await db!
            .from('plans')
            .insert({ name: planName, months: planMonths, fee: totalFee })
            .select('id')
            .single();
          if (planErr) throw new Error(`Plan "${planName}": ${planErr.message}`);
          planId = Number(newPlan.id);
          planCache.set(planKey, planId);
        }

        const endDate = endDateRaw ?? addMonthsClamped(startDate, planMonths);
        const { data: membership, error: memErr } = await db!
          .from('memberships')
          .insert({
            person_id: person.id,
            plan_id: planId,
            start_date: startDate,
            end_date: endDate,
            total_fee: totalFee,
          })
          .select('id')
          .single();

        if (memErr) throw new Error(`Membership: ${memErr.message}`);

        if (paidAmount > 0) {
          const { error: payErr } = await db!.from('payments').insert({
            membership_id: membership.id,
            amount: paidAmount,
            paid_on: paidOn,
            mode,
          });
          if (payErr) throw new Error(`Payment: ${payErr.message}`);
        }
      }

      imported += 1;
    } catch (err) {
      console.error(`Row ${rowNum} failed:`, err instanceof Error ? err.message : err);
      failed += 1;
    }
  }

  console.log(`Done. Imported: ${imported}, Skipped duplicates: ${skipped}, Failed: ${failed}`);
}

main().catch((err) => {
  console.error('Import error:', err instanceof Error ? err.message : err);
  process.exit(1);
});

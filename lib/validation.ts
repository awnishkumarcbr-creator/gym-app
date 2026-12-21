/**
 * Pure server-side validation. Every API route validates with these functions before
 * touching the database. Error values are short codes that the UI translates.
 */

import { isValidDateString, roundMoney, todayIST } from './date';
import type { Lang, PaymentMode, PersonStatus } from './types';

export const PAYMENT_MODES: PaymentMode[] = ['cash', 'upi', 'card'];
export const LANGUAGES: Lang[] = ['hi', 'en'];
export const PERSON_STATUSES: PersonStatus[] = ['inquiry', 'trial', 'member', 'expired'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MONEY = 10_000_000;

export type FieldErrors = Record<string, string>;
export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: FieldErrors };

/**
 * Normalise an Indian mobile number to +91XXXXXXXXXX.
 * Accepts "98765 43210", "098765-43210", "+91 98765 43210", "919876543210", etc.
 * Returns null when the result is not a valid 10-digit Indian mobile (starting 6-9).
 */
export function normalizeMobile(input: unknown): string | null {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  let digits = String(input).replace(/\D/g, '');
  digits = digits.replace(/^0+/, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

/** Parse a rupee amount (string or number) with at most 2 decimals. Null when invalid. */
export function parseMoney(input: unknown): number | null {
  let raw: string;
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    raw = String(input);
  } else if (typeof input === 'string') {
    raw = input.trim().replace(/,/g, '').replace(/\s/g, '');
  } else {
    return null;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value > MAX_MONEY) return null;
  return roundMoney(value);
}

/** Parse a positive integer (e.g. plan id or months). */
export function parsePositiveInt(input: unknown, max = 100_000): number | null {
  const raw = typeof input === 'number' ? String(input) : typeof input === 'string' ? input.trim() : '';
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > max) return null;
  return value;
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

function cleanText(input: unknown): string {
  if (typeof input !== 'string') return '';
  // Remove control characters we never want in names/addresses, collapse whitespace.
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Fields accepted from the public inquiry form and the admin "add inquiry" form. */
export type InquiryInput = {
  name: string;
  mobile: string;
  dob: string;
  address: string;
  language: Lang;
  aadhaar_last4: string | null;
  consent: true;
};

export type InquiryErrorCode =
  | 'name_required'
  | 'name_length'
  | 'mobile_invalid'
  | 'dob_required'
  | 'dob_invalid'
  | 'dob_future'
  | 'dob_too_old'
  | 'address_required'
  | 'address_length'
  | 'language_invalid'
  | 'aadhaar_invalid'
  | 'aadhaar_consent_required'
  | 'consent_required';

export function validateInquiry(
  raw: Record<string, unknown>,
  options: { today?: string } = {},
): ValidationResult<InquiryInput> {
  const errors: FieldErrors = {};
  const today = options.today ?? todayIST();

  const name = cleanText(raw.name);
  if (!name) errors.name = 'name_required';
  else if (name.length < 2 || name.length > 100) errors.name = 'name_length';

  const mobile = normalizeMobile(raw.mobile);
  if (!mobile) errors.mobile = 'mobile_invalid';

  const dob = typeof raw.dob === 'string' ? raw.dob.trim() : '';
  if (!dob) errors.dob = 'dob_required';
  else if (!isValidDateString(dob)) errors.dob = 'dob_invalid';
  else if (dob > today) errors.dob = 'dob_future';
  else if (dob < '1900-01-01') errors.dob = 'dob_too_old';

  const address = cleanText(raw.address);
  if (!address) errors.address = 'address_required';
  else if (address.length < 5 || address.length > 300) errors.address = 'address_length';

  const language = raw.language;
  if (language !== 'hi' && language !== 'en') errors.language = 'language_invalid';

  const consent = raw.consent === true;

  // Privacy: only 4 digits are ever accepted, and only with consent.
  const aadhaarRaw =
    raw.aadhaar_last4 === undefined || raw.aadhaar_last4 === null
      ? ''
      : String(raw.aadhaar_last4).trim();
  let aadhaarLast4: string | null = null;
  if (aadhaarRaw) {
    if (!consent) {
      errors.aadhaar_last4 = 'aadhaar_consent_required';
    } else if (!/^\d{4}$/.test(aadhaarRaw)) {
      // This also rejects anyone who pastes a full 12-digit Aadhaar number.
      errors.aadhaar_last4 = 'aadhaar_invalid';
    } else {
      aadhaarLast4 = aadhaarRaw;
    }
  }

  if (!consent) errors.consent = 'consent_required';

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      name,
      mobile: mobile as string,
      dob,
      address,
      language: language as Lang,
      aadhaar_last4: aadhaarLast4,
      consent: true,
    },
  };
}

export type PlanInput = { name: string; months: number; fee: number };

export function validatePlan(raw: Record<string, unknown>): ValidationResult<PlanInput> {
  const errors: FieldErrors = {};
  const name = cleanText(raw.name);
  if (!name) errors.name = 'name_required';
  else if (name.length > 60) errors.name = 'name_length';

  const months = parsePositiveInt(raw.months, 120);
  if (months === null) errors.months = 'months_invalid';

  const fee = parseMoney(raw.fee);
  if (fee === null) errors.fee = 'fee_invalid';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { name, months: months as number, fee: fee as number } };
}

export type MembershipInput = {
  person_id: string;
  plan_id: number;
  start_date: string;
  total_fee: number;
  first_payment: number;
  mode: PaymentMode;
};

export function validateMembershipInput(
  raw: Record<string, unknown>,
): ValidationResult<MembershipInput> {
  const errors: FieldErrors = {};

  if (!isUuid(raw.person_id)) errors.person_id = 'person_invalid';
  const planId = parsePositiveInt(raw.plan_id);
  if (planId === null) errors.plan_id = 'plan_invalid';

  const startDate = typeof raw.start_date === 'string' ? raw.start_date.trim() : '';
  if (!isValidDateString(startDate)) errors.start_date = 'start_date_invalid';

  const totalFee = parseMoney(raw.total_fee);
  if (totalFee === null) errors.total_fee = 'total_fee_invalid';

  const firstPayment = parseMoney(raw.first_payment);
  if (firstPayment === null) errors.first_payment = 'first_payment_invalid';
  else if (totalFee !== null && firstPayment > totalFee) {
    errors.first_payment = 'first_payment_too_high';
  }

  const modeRaw = typeof raw.mode === 'string' ? raw.mode.toLowerCase() : '';
  const modeValid = PAYMENT_MODES.includes(modeRaw as PaymentMode);
  if (firstPayment !== null && firstPayment > 0 && !modeValid) {
    errors.mode = 'mode_invalid';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      person_id: raw.person_id as string,
      plan_id: planId as number,
      start_date: startDate,
      total_fee: totalFee as number,
      first_payment: firstPayment as number,
      mode: (modeValid ? modeRaw : 'cash') as PaymentMode,
    },
  };
}

export type PaymentInput = {
  membership_id: number;
  amount: number;
  paid_on: string;
  mode: PaymentMode;
  note: string | null;
};

export function validatePaymentInput(
  raw: Record<string, unknown>,
  options: { today?: string } = {},
): ValidationResult<PaymentInput> {
  const errors: FieldErrors = {};

  const membershipId = parsePositiveInt(raw.membership_id);
  if (membershipId === null) errors.membership_id = 'membership_invalid';

  const amount = parseMoney(raw.amount);
  if (amount === null || amount <= 0) errors.amount = 'amount_invalid';

  const mode = typeof raw.mode === 'string' ? raw.mode.toLowerCase() : '';
  if (!PAYMENT_MODES.includes(mode as PaymentMode)) errors.mode = 'mode_invalid';

  const paidOn = typeof raw.paid_on === 'string' ? raw.paid_on.trim() : '';
  if (!isValidDateString(paidOn)) errors.paid_on = 'paid_on_invalid';
  else if (paidOn > (options.today ?? todayIST())) {
    errors.paid_on = 'paid_on_future';
  } else if (paidOn < '2000-01-01') {
    errors.paid_on = 'paid_on_invalid';
  }

  const noteRaw = cleanText(raw.note);
  const note = noteRaw ? noteRaw.slice(0, 300) : null;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      membership_id: membershipId as number,
      amount: amount as number,
      paid_on: paidOn,
      mode: mode as PaymentMode,
      note,
    },
  };
}

export type ExtensionInput = {
  days: number;
  reason: string | null;
};

export function validateExtensionInput(
  raw: Record<string, unknown>,
): ValidationResult<ExtensionInput> {
  const errors: FieldErrors = {};
  const days = parsePositiveInt(raw.days, 365);
  if (days === null || days < 1 || days > 365) errors.days = 'extension_days_invalid';

  const reasonRaw = cleanText(raw.reason);
  const reason = reasonRaw ? reasonRaw.slice(0, 300) : null;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { days: days as number, reason } };
}

export type GymSettingsInput = {
  gym_name: string;
  gym_name_hi: string | null;
  logo_url: string | null;
  owner_phone: string | null;
  address: string | null;
  receipt_footer: string | null;
};

export function validateGymSettings(
  raw: Record<string, unknown>,
): ValidationResult<GymSettingsInput> {
  const errors: FieldErrors = {};
  const gymName = cleanText(raw.gym_name);
  if (!gymName) errors.gym_name = 'name_required';
  else if (gymName.length > 80) errors.gym_name = 'name_length';

  const gymNameHi = cleanText(raw.gym_name_hi) || null;
  const logoUrlRaw = typeof raw.logo_url === 'string' ? raw.logo_url.trim() : '';
  let logoUrl: string | null = null;
  if (logoUrlRaw) {
    if (/^https?:\/\//i.test(logoUrlRaw)) logoUrl = logoUrlRaw.slice(0, 500);
    else errors.logo_url = 'logo_url_invalid';
  }

  const ownerPhoneRaw = cleanText(raw.owner_phone);
  const ownerPhone = ownerPhoneRaw ? ownerPhoneRaw.slice(0, 20) : null;
  const address = cleanText(raw.address) ? cleanText(raw.address).slice(0, 300) : null;
  const receiptFooter = cleanText(raw.receipt_footer)
    ? cleanText(raw.receipt_footer).slice(0, 300)
    : null;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      gym_name: gymName,
      gym_name_hi: gymNameHi ? gymNameHi.slice(0, 80) : null,
      logo_url: logoUrl,
      owner_phone: ownerPhone,
      address,
      receipt_footer: receiptFooter,
    },
  };
}

export type PersonEditInput = {
  name: string;
  mobile: string;
  dob: string | null;
  address: string | null;
  language: Lang;
  aadhaar_last4: string | null;
  internal_note: string | null;
  expected_updated_at: string | null;
};

/** Server-side validation for admin editing a person's profile details. */
export function validatePersonEdit(
  raw: Record<string, unknown>,
  options: { today?: string } = {},
): ValidationResult<PersonEditInput> {
  const errors: FieldErrors = {};
  const today = options.today ?? todayIST();

  const name = cleanText(raw.name);
  if (!name) errors.name = 'name_required';
  else if (name.length < 2 || name.length > 100) errors.name = 'name_length';

  const mobile = normalizeMobile(raw.mobile);
  if (!mobile) errors.mobile = 'mobile_invalid';

  const dobRaw = typeof raw.dob === 'string' ? raw.dob.trim() : '';
  let dob: string | null = null;
  if (dobRaw) {
    if (!isValidDateString(dobRaw)) errors.dob = 'dob_invalid';
    else if (dobRaw > today) errors.dob = 'dob_future';
    else if (dobRaw < '1900-01-01') errors.dob = 'dob_too_old';
    else dob = dobRaw;
  }

  const addressRaw = cleanText(raw.address);
  let address: string | null = null;
  if (addressRaw) {
    if (addressRaw.length < 5 || addressRaw.length > 300) errors.address = 'address_length';
    else address = addressRaw;
  }

  const language = raw.language;
  if (language !== 'hi' && language !== 'en') errors.language = 'language_invalid';

  const aadhaarRaw =
    raw.aadhaar_last4 === undefined || raw.aadhaar_last4 === null
      ? ''
      : String(raw.aadhaar_last4).trim();
  let aadhaarLast4: string | null = null;
  if (aadhaarRaw) {
    if (!/^\d{4}$/.test(aadhaarRaw)) {
      errors.aadhaar_last4 = 'aadhaar_invalid';
    } else {
      aadhaarLast4 = aadhaarRaw;
    }
  }

  const noteRaw = cleanText(raw.internal_note);
  let internalNote: string | null = null;
  if (noteRaw) {
    if (noteRaw.length > 500) errors.internal_note = 'note_too_long';
    else internalNote = noteRaw;
  }

  const expectedUpdatedAt =
    typeof raw.updated_at === 'string' && raw.updated_at.trim() ? raw.updated_at.trim() : null;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      name,
      mobile: mobile as string,
      dob,
      address,
      language: language as Lang,
      aadhaar_last4: aadhaarLast4,
      internal_note: internalNote,
      expected_updated_at: expectedUpdatedAt,
    },
  };
}

import { describe, expect, it } from 'vitest';
import {
  normalizeMobile,
  parseMoney,
  validateInquiry,
  validateMembershipInput,
  validatePaymentInput,
  validatePlan,
} from '@/lib/validation';

const TODAY = '2026-12-20';
const PERSON_ID = '123e4567-e89b-12d3-a456-426614174000';

const validInquiry = {
  name: '  Amit   Sharma ',
  mobile: '98765 43210',
  dob: '1995-06-15',
  address: '12 MG Road, Pune',
  language: 'hi',
  aadhaar_last4: '',
  consent: true,
};

describe('normalizeMobile', () => {
  it.each([
    ['9876543210', '+919876543210'],
    ['98765 43210', '+919876543210'],
    ['+91 98765-43210', '+919876543210'],
    ['919876543210', '+919876543210'],
    ['09876543210', '+919876543210'],
    ['0091 98765 43210', '+919876543210'],
    [9876543210, '+919876543210'],
  ])('normalises %s to %s', (input, expected) => {
    expect(normalizeMobile(input)).toBe(expected);
  });

  it.each(['', '12345', '5876543210', '987654321', '98765432101', '+1 9876543210', 'abcdefghij', null])(
    'rejects invalid mobile %s',
    (input) => {
      expect(normalizeMobile(input)).toBeNull();
    },
  );
});

describe('parseMoney', () => {
  it('accepts rupees with up to two decimals', () => {
    expect(parseMoney('1000')).toBe(1000);
    expect(parseMoney(' 1,500.50 ')).toBe(1500.5);
    expect(parseMoney(0)).toBe(0);
    expect(parseMoney('0')).toBe(0);
  });
  it.each(['', '-5', '10.555', '1e3', 'abc', null, undefined, '10000001', Infinity, NaN])(
    'rejects %s',
    (input) => {
      expect(parseMoney(input)).toBeNull();
    },
  );
});

describe('validateInquiry', () => {
  it('returns clean data and enforces consent', () => {
    const result = validateInquiry(validInquiry, { today: TODAY });
    expect(result).toEqual({
      ok: true,
      data: {
        name: 'Amit Sharma',
        mobile: '+919876543210',
        dob: '1995-06-15',
        address: '12 MG Road, Pune',
        language: 'hi',
        aadhaar_last4: null,
        consent: true,
      },
    });
  });

  it('keeps only last 4 Aadhaar digits when consent is given', () => {
    const result = validateInquiry(
      { ...validInquiry, aadhaar_last4: '1234' },
      { today: TODAY },
    );
    expect(result.ok && result.data.aadhaar_last4).toBe('1234');
  });

  it('rejects a full 12-digit Aadhaar number', () => {
    const result = validateInquiry(
      { ...validInquiry, aadhaar_last4: '123456789012' },
      { today: TODAY },
    );
    expect(result).toEqual({ ok: false, errors: { aadhaar_last4: 'aadhaar_invalid' } });
  });

  it('rejects Aadhaar digits without consent and missing consent', () => {
    expect(
      validateInquiry({ ...validInquiry, consent: false, aadhaar_last4: '1234' }, { today: TODAY }),
    ).toEqual({
      ok: false,
      errors: { aadhaar_last4: 'aadhaar_consent_required', consent: 'consent_required' },
    });
  });

  it('reports all missing fields', () => {
    const result = validateInquiry({}, { today: TODAY });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(
        ['address', 'consent', 'dob', 'language', 'mobile', 'name'].sort(),
      );
    }
  });

  it('rejects invalid, future and too-old dates of birth', () => {
    const run = (dob: string) => validateInquiry({ ...validInquiry, dob }, { today: TODAY });
    expect(!run('2026-02-30').ok && run('2026-02-30')).toMatchObject({ errors: { dob: 'dob_invalid' } });
    expect(run('2026-12-21')).toMatchObject({ errors: { dob: 'dob_future' } });
    expect(run('1899-12-31')).toMatchObject({ errors: { dob: 'dob_too_old' } });
    expect(run(TODAY).ok).toBe(true);
  });

  it('enforces field lengths and language values', () => {
    const result = validateInquiry(
      { ...validInquiry, name: 'A', mobile: '123', address: 'x', language: 'fr' },
      { today: TODAY },
    );
    expect(result).toEqual({
      ok: false,
      errors: {
        name: 'name_length',
        mobile: 'mobile_invalid',
        address: 'address_length',
        language: 'language_invalid',
      },
    });
  });
});

describe('validatePlan', () => {
  it('accepts a valid plan', () => {
    expect(validatePlan({ name: ' Monthly ', months: '1', fee: '1000' })).toEqual({
      ok: true,
      data: { name: 'Monthly', months: 1, fee: 1000 },
    });
  });
  it('rejects bad months and fee', () => {
    expect(validatePlan({ name: '', months: 0, fee: -1 })).toEqual({
      ok: false,
      errors: { name: 'name_required', months: 'months_invalid', fee: 'fee_invalid' },
    });
    expect(validatePlan({ name: 'X', months: 121, fee: 0 }).ok).toBe(false);
  });
});

describe('validateMembershipInput', () => {
  const valid = {
    person_id: PERSON_ID,
    plan_id: 2,
    start_date: '2026-12-20',
    total_fee: '2700',
    first_payment: '1000',
    mode: 'UPI',
  };

  it('accepts valid input and lowercases the mode', () => {
    expect(validateMembershipInput(valid)).toEqual({
      ok: true,
      data: {
        person_id: PERSON_ID,
        plan_id: 2,
        start_date: '2026-12-20',
        total_fee: 2700,
        first_payment: 1000,
        mode: 'upi',
      },
    });
  });

  it('allows a zero first payment without a payment mode', () => {
    const result = validateMembershipInput({ ...valid, first_payment: 0, mode: '' });
    expect(result.ok && result.data).toMatchObject({ first_payment: 0, mode: 'cash' });
  });

  it('rejects first payment above total and bad ids/dates', () => {
    expect(
      validateMembershipInput({
        ...valid,
        person_id: 'nope',
        plan_id: 'x',
        start_date: '2026-02-30',
        total_fee: '500',
        first_payment: '600',
      }),
    ).toEqual({
      ok: false,
      errors: {
        person_id: 'person_invalid',
        plan_id: 'plan_invalid',
        start_date: 'start_date_invalid',
        first_payment: 'first_payment_too_high',
      },
    });
  });

  it('requires a valid mode when money is collected', () => {
    expect(validateMembershipInput({ ...valid, mode: 'cheque' })).toEqual({
      ok: false,
      errors: { mode: 'mode_invalid' },
    });
  });
});

describe('validatePaymentInput', () => {
  const valid = { membership_id: 5, amount: '500', mode: 'cash', paid_on: '2026-12-20' };
  it('accepts a valid payment', () => {
    expect(validatePaymentInput(valid, { today: TODAY })).toEqual({
      ok: true,
      data: { membership_id: 5, amount: 500, mode: 'cash', paid_on: '2026-12-20', note: null },
    });
  });
  it('rejects zero amount, bad mode and future date', () => {
    expect(
      validatePaymentInput(
        { membership_id: 0, amount: '0', mode: 'bitcoin', paid_on: '2026-12-21' },
        { today: TODAY },
      ),
    ).toEqual({
      ok: false,
      errors: {
        membership_id: 'membership_invalid',
        amount: 'amount_invalid',
        mode: 'mode_invalid',
        paid_on: 'paid_on_future',
      },
    });
  });
});

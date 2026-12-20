/** Shared domain types used by the app, API routes and scripts. */

export type Lang = 'hi' | 'en';
export type PersonStatus = 'inquiry' | 'trial' | 'member' | 'expired';
export type PaymentMode = 'cash' | 'upi' | 'card';
export type MemberFilter = 'all' | 'expiring' | 'dues' | 'expired';
export type MessageKind =
  | 'welcome'
  | 'trial_followup'
  | 'expiry_5'
  | 'expiry_2'
  | 'expiry_1'
  | 'due_reminder';
export type MessageStatus = 'sent' | 'failed';

export type Plan = {
  id: number;
  name: string;
  months: number;
  fee: number;
  created_at?: string;
};

export type Person = {
  id: string;
  member_code: string;
  name: string;
  mobile: string;
  dob: string | null;
  address: string | null;
  aadhaar_last4: string | null;
  status: PersonStatus;
  trial_start: string | null;
  trial_end: string | null;
  language: Lang;
  consent: boolean;
  created_at: string;
};

export type Membership = {
  id: number;
  person_id: string;
  plan_id: number;
  start_date: string;
  end_date: string;
  total_fee: number;
  created_at: string;
};

export type Payment = {
  id: number;
  membership_id: number;
  amount: number;
  paid_on: string;
  mode: PaymentMode;
  created_at: string;
};

export type MessageLog = {
  id: number;
  person_id: string;
  membership_id: number | null;
  kind: MessageKind;
  sent_at: string;
  status: MessageStatus;
};

/** One row of the `member_summary` SQL view (numbers normalised to JS numbers). */
export type MemberSummary = {
  membership_id: number;
  person_id: string;
  member_code: string;
  person_name: string;
  mobile: string;
  language: Lang;
  person_status: PersonStatus;
  plan_id: number;
  plan_name: string;
  start_date: string;
  end_date: string;
  total_fee: number;
  paid: number;
  due: number;
  days_left: number;
  created_at: string;
};

/** A reminder chosen by the planner, before it is sent. */
export type ReminderCandidate = {
  kind: Exclude<MessageKind, 'welcome'>;
  person_id: string;
  person_name: string;
  mobile: string;
  language: Lang;
  membership_id: number | null;
  plan_name?: string;
  end_date?: string;
  due?: number;
};

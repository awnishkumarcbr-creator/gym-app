/** Shared domain types used by the app, API routes and scripts. */

export type Lang = 'hi' | 'en';
export type AdminRole = 'super_admin' | 'admin';
export type AdminUser = {
  id: number;
  email: string;
  role: AdminRole;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
  created_at: string;
};
export type PersonStatus = 'inquiry' | 'trial' | 'member' | 'expired' | 'inactive';
export type PaymentMode = 'cash' | 'upi' | 'card';
export type MemberFilter =
  | 'all'
  | 'expiring'
  | 'overdue'
  | 'overdue30'
  | 'dues'
  | 'expired'
  | 'inactive';
export type MessageKind =
  | 'welcome'
  | 'trial_followup'
  | 'expiry_5'
  | 'expiry_2'
  | 'expiry_1'
  | 'due_reminder'
  | 'overdue'
  | 'payment_received'
  | 'membership_extended';
export type MessageStatus = 'sent' | 'failed' | 'manual_opened';
export type WhatsAppMode = 'manual' | 'api';

export type GymSettings = {
  id: number;
  gym_name: string;
  gym_name_hi: string | null;
  logo_url: string | null;
  logo_data: string | null;
  owner_phone: string | null;
  address: string | null;
  receipt_footer: string | null;
  terms_en: string | null;
  terms_hi: string | null;
  terms_version: number;
  updated_at?: string;
};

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
  consent_at?: string | null;
  terms_version?: number | null;
  mobile_verified: boolean;
  deactivated_at: string | null;
  deactivation_reason: string | null;
  internal_note?: string | null;
  updated_at?: string | null;
  created_at: string;
};

export type PersonChange = {
  id: number;
  person_id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  changed_at: string;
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

export type MembershipExtension = {
  id: number;
  membership_id: number;
  person_id: string;
  days: number;
  old_end_date: string;
  new_end_date: string;
  reason: string | null;
  created_at: string;
};

export type Payment = {
  id: number;
  membership_id: number;
  amount: number;
  paid_on: string;
  mode: PaymentMode;
  note: string | null;
  is_voided: boolean;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
};

export type CollectionPaymentRow = {
  id: number;
  membership_id: number;
  person_id: string;
  member_code: string;
  person_name: string;
  amount: number;
  paid_on: string;
  mode: PaymentMode;
  note: string | null;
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
  is_overdue: boolean;
  overdue_days: number;
  deactivated_at: string | null;
  deactivation_reason: string | null;
  mobile_verified: boolean;
  created_at: string;
};

/** A reminder chosen by the automated API planner, before it is sent. */
export type ReminderCandidate = {
  kind: Exclude<MessageKind, 'welcome' | 'overdue' | 'payment_received' | 'membership_extended'>;
  person_id: string;
  person_name: string;
  mobile: string;
  language: Lang;
  membership_id: number | null;
  plan_name?: string;
  end_date?: string;
  due?: number;
};

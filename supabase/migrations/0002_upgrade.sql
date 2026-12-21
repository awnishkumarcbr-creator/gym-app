-- ============================================================================
-- GymSathi upgrade migration (0002_upgrade.sql)
-- Idempotent: safe to run more than once in Supabase Dashboard -> SQL Editor.
-- Does NOT drop, rename, or delete any existing tables or data.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. people: add 'inactive' status, deactivation metadata, and mobile_verified
-- ---------------------------------------------------------------------------

alter table public.people
  add column if not exists deactivated_at timestamptz,
  add column if not exists deactivation_reason text,
  add column if not exists mobile_verified boolean not null default false;

-- Update status check constraint to allow 'inactive' (soft delete).
alter table public.people drop constraint if exists people_status_chk;
alter table public.people
  add constraint people_status_chk
  check (status in ('inquiry', 'trial', 'member', 'expired', 'inactive'));

create index if not exists people_deactivated_at_idx
  on public.people (deactivated_at desc)
  where status = 'inactive';

-- ---------------------------------------------------------------------------
-- 2. message_log: allow 'manual_opened' status and 'overdue' kind.
--    Keep uniqueness strictly for automated API rows ('sent' / 'failed') so
--    manual click-to-chat rows can always be recorded alongside API rows.
-- ---------------------------------------------------------------------------

alter table public.message_log drop constraint if exists message_log_status_chk;
alter table public.message_log
  add constraint message_log_status_chk
  check (status in ('sent', 'failed', 'manual_opened'));

alter table public.message_log drop constraint if exists message_log_kind_chk;
alter table public.message_log
  add constraint message_log_kind_chk
  check (
    kind in (
      'welcome',
      'trial_followup',
      'expiry_5',
      'expiry_2',
      'expiry_1',
      'due_reminder',
      'overdue'
    )
  );

alter table public.message_log drop constraint if exists message_log_unique;
create unique index if not exists message_log_api_unique_idx
  on public.message_log (person_id, membership_id, kind) nulls not distinct
  where status in ('sent', 'failed');

create index if not exists message_log_manual_idx
  on public.message_log (person_id, sent_at desc)
  where status = 'manual_opened';

-- ---------------------------------------------------------------------------
-- 3. member_summary view: append is_overdue, overdue_days, deactivation cols,
--    and mobile_verified (existing columns preserved in identical order).
-- ---------------------------------------------------------------------------

create or replace view public.member_summary
with (security_invoker = true) as
select
  m.id            as membership_id,
  p.id            as person_id,
  p.member_code   as member_code,
  p.name          as person_name,
  p.mobile        as mobile,
  p.language      as language,
  p.status        as person_status,
  pl.id           as plan_id,
  pl.name         as plan_name,
  m.start_date    as start_date,
  m.end_date      as end_date,
  m.total_fee     as total_fee,
  coalesce(sum(pay.amount), 0)::numeric(12, 2) as paid,
  (m.total_fee - coalesce(sum(pay.amount), 0))::numeric(12, 2) as due,
  (m.end_date - ((now() at time zone 'Asia/Kolkata')::date))::integer as days_left,
  m.created_at    as created_at,
  (
    m.end_date < ((now() at time zone 'Asia/Kolkata')::date)
    and p.status <> 'inactive'
  )               as is_overdue,
  (
    case
      when m.end_date < ((now() at time zone 'Asia/Kolkata')::date)
       and p.status <> 'inactive'
      then (((now() at time zone 'Asia/Kolkata')::date) - m.end_date)::integer
      else 0
    end
  )               as overdue_days,
  p.deactivated_at      as deactivated_at,
  p.deactivation_reason as deactivation_reason,
  p.mobile_verified     as mobile_verified
from public.memberships m
join public.people p  on p.id = m.person_id
join public.plans pl  on pl.id = m.plan_id
left join public.payments pay on pay.membership_id = m.id
group by m.id, p.id, pl.id;

revoke all on table public.member_summary from public, anon, authenticated;
grant select on table public.member_summary to service_role;

-- ---------------------------------------------------------------------------
-- 4. make_member(): clear deactivation metadata when renewing an inactive person
-- ---------------------------------------------------------------------------

create or replace function public.make_member(
  person_id     uuid,
  plan_id       bigint,
  start_date    date,
  total_fee     numeric,
  first_payment numeric,
  mode          text
)
returns public.memberships
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_months     integer;
  v_end_date   date;
  v_mode       text;
  v_membership public.memberships;
begin
  if make_member.start_date is null then
    raise exception 'start_date_required' using errcode = '22023';
  end if;
  if make_member.total_fee is null or make_member.total_fee < 0 then
    raise exception 'invalid_total_fee' using errcode = '22023';
  end if;
  if make_member.first_payment is null
     or make_member.first_payment < 0
     or make_member.first_payment > make_member.total_fee then
    raise exception 'invalid_first_payment' using errcode = '22023';
  end if;

  v_mode := lower(btrim(coalesce(make_member.mode, '')));
  if make_member.first_payment > 0 and v_mode not in ('cash', 'upi', 'card') then
    raise exception 'invalid_payment_mode' using errcode = '22023';
  end if;

  perform 1 from public.people pe where pe.id = make_member.person_id for update;
  if not found then
    raise exception 'person_not_found' using errcode = 'P0002';
  end if;

  select pl.months into v_months from public.plans pl where pl.id = make_member.plan_id;
  if not found then
    raise exception 'plan_not_found' using errcode = 'P0002';
  end if;

  v_end_date := (make_member.start_date + make_interval(months => v_months))::date;

  insert into public.memberships (person_id, plan_id, start_date, end_date, total_fee)
  values (
    make_member.person_id,
    make_member.plan_id,
    make_member.start_date,
    v_end_date,
    make_member.total_fee
  )
  returning * into v_membership;

  if make_member.first_payment > 0 then
    insert into public.payments (membership_id, amount, paid_on, mode)
    values (
      v_membership.id,
      make_member.first_payment,
      (now() at time zone 'Asia/Kolkata')::date,
      v_mode
    );
  end if;

  update public.people
     set status = 'member',
         deactivated_at = null,
         deactivation_reason = null
   where id = make_member.person_id;

  return v_membership;
end;
$$;

revoke all on function public.make_member(uuid, bigint, date, numeric, numeric, text)
  from public, anon, authenticated;
grant execute on function public.make_member(uuid, bigint, date, numeric, numeric, text)
  to service_role;

-- ---------------------------------------------------------------------------
-- 5. gym_otp_codes: WhatsApp OTP verification store (RLS on, NO public policies)
-- ---------------------------------------------------------------------------

create table if not exists public.gym_otp_codes (
  id         bigint generated by default as identity primary key,
  mobile     text not null,
  code_hash  text not null,
  expires_at timestamptz not null,
  attempts   integer not null default 0,
  used       boolean not null default false,
  created_at timestamptz not null default now(),
  constraint gym_otp_codes_mobile_chk check (mobile ~ '^\+91[6-9][0-9]{9}$'),
  constraint gym_otp_codes_attempts_chk check (attempts >= 0)
);

create index if not exists gym_otp_codes_mobile_idx
  on public.gym_otp_codes (mobile, created_at desc);

create index if not exists gym_otp_codes_expires_idx
  on public.gym_otp_codes (expires_at);

alter table public.gym_otp_codes enable row level security;

revoke all on table public.gym_otp_codes from public, anon, authenticated;
grant select, insert, update, delete on table public.gym_otp_codes to service_role;

revoke all on sequence public.gym_otp_codes_id_seq from public, anon, authenticated;
grant usage, select on sequence public.gym_otp_codes_id_seq to service_role;

-- ============================================================================
-- GymSathi upgrade migration (0004_logo_password_terms.sql)
-- Idempotent: safe to run more than once in Supabase Dashboard -> SQL Editor.
-- Does NOT drop, rename, or delete any existing tables or data.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. gym_settings: logo_data (base64 data URL) + editable terms + version
--    Keeps existing logo_url intact for backward compatibility.
-- ---------------------------------------------------------------------------

alter table public.gym_settings
  add column if not exists logo_data text,
  add column if not exists terms_en text,
  add column if not exists terms_hi text,
  add column if not exists terms_version integer not null default 1;

alter table public.gym_settings drop constraint if exists gym_settings_terms_version_chk;
alter table public.gym_settings
  add constraint gym_settings_terms_version_chk check (terms_version >= 1);

-- ---------------------------------------------------------------------------
-- 2. admins: session invalidation on password change/reset
-- ---------------------------------------------------------------------------

alter table public.admins
  add column if not exists session_version integer not null default 1,
  add column if not exists password_changed_at timestamptz;

-- ---------------------------------------------------------------------------
-- 3. people: consent timestamp + accepted terms version
-- ---------------------------------------------------------------------------

alter table public.people
  add column if not exists consent_at timestamptz,
  add column if not exists terms_version integer;

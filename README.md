# GymSathi — Simple Gym Management Web App

A mobile-friendly bilingual (**English & Hindi**) gym management web app for small gyms in India, built with **Next.js (App Router, TypeScript)** and **Tailwind CSS**, using **Supabase strictly as a Postgres database**.

- The browser **never** talks to Supabase directly.
- All database access happens on the server with the `service_role` key.
- Row Level Security (RLS) is enabled on every table with **no public policies**, so the `anon` key can read nothing.
- Admin login, business logic, manual WhatsApp click-to-chat, and optional WhatsApp API / OTP jobs all live inside Next.js.
- All dates use **IST (`Asia/Kolkata`)**.

---

## What Changed in This Upgrade

1. **Overdue memberships + Soft-delete Deactivate/Reactivate**
   - `people.status` now supports `'inactive'` with `deactivated_at` and `deactivation_reason` (no hard deletes anywhere).
   - `member_summary` now returns `is_overdue`, `overdue_days`, `deactivated_at`, `deactivation_reason`, and `mobile_verified`.
   - Inactive profiles are excluded from all default lists, dashboard counts, CSV export, WhatsApp list, and daily reminders cron.
   - Dashboard shows a red **Overdue** card and an **Overdue Members** section with **WhatsApp**, **Renew**, and **Deactivate** buttons.
   - Members list highlights overdue rows in red with **Overdue N days** badges, expiring soon in amber, has dues in orange, and adds **Overdue**, **Overdue 30+ days**, and **Inactive** filters (with **Reactivate**).
   - Duplicate mobile belonging to an inactive person shows a clear message on `/inquiry` and lets admins **Reactivate** or **Renew** directly in `/admin/inquiries`.
2. **Manual WhatsApp Click-to-Chat (default `WHATSAPP_MODE="manual"`)**
   - Green `<a href="https://wa.me/..." target="_blank" rel="noopener noreferrer">` WhatsApp buttons on Dashboard cards/rows, Members list, Member detail, and Inquiries/Trials.
   - New **`/admin/whatsapp`** page ("Today's WhatsApp List") with 4 sections: Expiring (≤ 5 days), Overdue, Members with Dues, and Trials Ending.
   - Clicking a button logs `status = 'manual_opened'` in `message_log` and marks **Opened today ✓** (meaning the chat was opened, *not* confirmed sent).
   - Existing Meta Cloud API automation stays intact and runs when `WHATSAPP_MODE="api"`.
3. **WhatsApp OTP on Public Inquiry (built, disabled by default via `OTP_ENABLED="false"`)**
   - When enabled, `/inquiry` switches to a two-step flow (Details → **Send OTP** → Verify 6-digit code → Submit) with a 45s resend timer, max 3 sends/hour per mobile, max 5 wrong attempts, and a signed 15-minute mobile-bound token.
   - New `gym_otp_codes` table (hashed codes only, RLS on, no public policies). Expired rows are cleaned up inside the daily cron route.
   - Shows a **Verified** badge in admin lists and member detail when `mobile_verified = true`.
4. **Colorful Modern UI Redesign + Web App Manifest**
   - Centralized Tailwind theme/CSS variables in [app/globals.css](app/globals.css) with `lucide-react` icons, colorful stat cards, fixed status badge colors, sticky table headers, toasts, confirmation dialogs, loading skeletons, and mobile-first layout.
   - Built-in Web App Manifest at [app/manifest.ts](app/manifest.ts) so the admin panel can be added to a phone's home screen.

---

## 1. Run Database Migrations in Supabase

Run these SQL files in **Supabase Dashboard → SQL Editor** in order (all upgrade migrations are idempotent and preserve existing data):
1. Fresh DB only: [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql)
2. Overdue, Deactivate, Manual WhatsApp & OTP: [supabase/migrations/0002_upgrade.sql](supabase/migrations/0002_upgrade.sql)
3. Gym Settings, Membership Extensions, Payment Void & Collections: [supabase/migrations/0003_settings_extensions_collections.sql](supabase/migrations/0003_settings_extensions_collections.sql)
4. Logo Upload, Password Change Session Versioning & Mandatory Terms: [supabase/migrations/0004_logo_password_terms.sql](supabase/migrations/0004_logo_password_terms.sql)
5. Admin Users Management & Forgot Password Resets: [supabase/migrations/0005_admin_users_and_resets.sql](supabase/migrations/0005_admin_users_and_resets.sql)
6. Edit Member Details, Concurrency & Audit Log: **[supabase/migrations/0006_edit_person_audit.sql](supabase/migrations/0006_edit_person_audit.sql)**

### New Database Objects in `0006`
- **`people`**: adds `internal_note` (`text`) and `updated_at` (`timestamptz`) for optimistic concurrency control.
- **`person_changes`**: field-level audit log (`person_id`, `field`, `old_value`, `new_value`, `changed_by`, `changed_at`; RLS enabled, zero public policies).
- **`update_person_with_audit(...)`**: updates editable fields atomically, logs one row per changed field, rejects stale edits, and resets `mobile_verified = false` when the mobile number changes.

### New Database Objects in `0005`
- **`admins`**: adds `role` (`'super_admin' | 'admin'`, existing admin automatically promoted to `super_admin`), `is_active`, `must_change_password`, and `last_login_at`.
- **`admin_password_resets`**: stores SHA-256 hashes of single-use 30-minute reset tokens (RLS enabled, zero public policies).

### New Database Objects in `0004`
- **`gym_settings`**: adds `logo_data` (base64 data URL, max 300 KB PNG/JPG/SVG; keeps existing `logo_url` readable), `terms_en`, `terms_hi`, `terms_version` (auto-incremented when terms change).
- **`admins`**: adds `session_version` (default `1`) and `password_changed_at` so changing or resetting a password immediately signs out all other sessions.
- **`people`**: adds `consent_at` (`timestamptz`) and `terms_version` (`integer`).

### New Database Objects in `0003`
- **`gym_settings`** (single-row table): `gym_name`, `gym_name_hi`, `logo_url`, `owner_phone`, `address`, `receipt_footer`. Used everywhere (headers, page titles, inquiry form, WhatsApp messages, receipts).
- **`gym_membership_extensions`** + SQL function **`extend_membership(p_membership_id, p_days, p_reason)`**: atomically extends `end_date` by 1–365 days and logs the change.
- **`payments`** new columns: `note`, `is_voided`, `voided_at`, `void_reason` (soft-void only, never hard-deleted). `member_summary` excludes voided payments from `paid` and `due`.
- **`message_log`**: supports `payment_received` and `membership_extended` kinds; partial unique index keeps reminder deduplication while allowing multiple receipts/extensions in API mode.

### Admin Pages
- `/admin` — Dashboard (counts incl. **Inactive**, **Total dues** with Active/Overdue breakdown & separate Inactive unpaid line, **Today's collection**, **This month's collection**, **Overdue members** section)
- `/admin/inquiries` — Inquiries & Trials
- `/admin/members` — Members list (filters incl. Overdue, Overdue 30+, Inactive; **WhatsApp**, **Collect payment**, **Extend**, **Renew**, **Deactivate**)
- `/admin/members/[id]` — Member detail (personal details, **Edit** button, **Internal Note**, **Change history** audit log, **Extension history**, **Payment history** with **Void**, **Message log**)
- `/admin/dues` — Pending Dues sorted by highest due, Active / Expired-overdue / Inactive tabs
- `/admin/collections` — IST Collections report with presets, mode breakdown, per-day bar chart, CSV export (includes inactive members' payments, excludes voided)
- `/admin/whatsapp` — Today's WhatsApp click-to-chat list
- `/admin/plans` — Membership plans
- `/admin/settings` — Editable gym name (EN/HI), **logo upload** (PNG/JPG/SVG ≤ 300 KB via `/api/logo`, or remove logo), owner phone, address, receipt footer, and **editable Terms & Privacy text (EN/HI)** with automatic versioning
- `/admin/account` — **Change password** (min 10 chars, show/hide toggle, signs out all other sessions while keeping the current session signed in)
- `/admin/users` — **Super Admin only**: list admins, **Add admin** (with temporary password), **Reset password** (shows one-time random password and forces change on next login), and **Disable / Enable** (last active `super_admin` is protected server-side)
- `/admin/forgot` & `/admin/reset` — **Forgot password by email** (visible only when email is configured or in `NODE_ENV=development`)
- `/terms` — Public mobile-friendly **Terms & Privacy Policy** page linked from the mandatory inquiry consent checkbox

---

## 2. Environment Variables & Feature Flags

Copy `.env.example` to `.env.local` (and mirror these in **Vercel → Project → Settings → Environment Variables**):

| Variable | Default | Description |
| --- | --- | --- |
| `SUPABASE_URL` | — | Your Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | — | Server-only `service_role` key (never expose to browser) |
| `SESSION_SECRET` | — | Random string, **≥ 32 chars** (`openssl rand -base64 48`) |
| `CRON_SECRET` | — | Random string protecting `/api/cron/send-reminders` (`openssl rand -hex 32`) |
| `WHATSAPP_MODE` | `manual` | `"manual"` (click-to-chat only) or `"api"` (enable automated API reminders + welcome messages; manual buttons stay available too) |
| `OTP_ENABLED` | `false` | `"false"` (inquiry works directly) or `"true"` (require WhatsApp OTP on public `/inquiry`) |
| `DRY_RUN` | `true` | Keep `true` while testing. With `DRY_RUN=true`, OTP codes print only in the local dev terminal (`NODE_ENV=development`). |
| `WHATSAPP_TOKEN` | — | Meta Cloud API permanent token (needed only for `WHATSAPP_MODE=api` or `OTP_ENABLED=true`) |
| `WHATSAPP_PHONE_NUMBER_ID` | — | Meta Phone Number ID |
| `WHATSAPP_API_VERSION` | `v21.0` | Meta Graph API version |
| `GYM_NAME` | `GymSathi` | Display name shown across UI and WhatsApp messages |
| `REMIND_DUES` | `true` | Set `false` to skip `due_reminder` in API cron |
| `APP_URL` | — | Public app URL used in password reset emails (e.g. `https://mygym.vercel.app`) |
| `EMAIL_FROM` | — | Sender address for reset emails |
| `RESEND_API_KEY` | — | Option 1: Resend API key (recommended for Vercel) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | — | Option 2: SMTP credentials (e.g. Gmail with an App Password) |

### Setting Up Forgot Password Email (Optional)
- **Resend (recommended):** create an account at [resend.com](https://resend.com), verify your sender domain (or use Resend's test sender), copy `RESEND_API_KEY`, and set `APP_URL`, `EMAIL_FROM`, and `RESEND_API_KEY` in Vercel.
- **Gmail SMTP:** enable 2-Step Verification on your Google account, create an **App Password** under Security → App Passwords, then set `APP_URL`, `EMAIL_FROM` (your Gmail address), `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER` (your Gmail), and `SMTP_PASS` (the 16-character App Password).
- **Emergency recovery (no email needed):** run `npm run reset-admin-password` locally with your `.env.local` pointing at Supabase to reset any admin password and invalidate old sessions.

---

## 3. Switching to API Mode or Enabling OTP Later

### Enable automated WhatsApp API reminders (`WHATSAPP_MODE="api"`)
1. Create a Meta App at [developers.facebook.com](https://developers.facebook.com), add **WhatsApp**, generate a permanent System User token (`WHATSAPP_TOKEN`), and note your `WHATSAPP_PHONE_NUMBER_ID`.
2. Submit the 12 templates below in **WhatsApp Manager → Message Templates** (exact names & language codes match [lib/whatsapp/config.ts](lib/whatsapp/config.ts)).
3. Once approved, set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_MODE=api`, and `DRY_RUN=false` in Vercel and redeploy.
4. [vercel.json](vercel.json) calls `/api/cron/send-reminders` daily at `30 3 * * *` (**09:00 AM IST**).

### Enable WhatsApp OTP on `/inquiry` (`OTP_ENABLED="true"`)
1. Submit two `AUTHENTICATION` category templates (with copy-code button) in Meta WhatsApp Manager matching `WHATSAPP_OTP_TEMPLATE` in [lib/whatsapp/config.ts](lib/whatsapp/config.ts):
   - `gym_otp_verification_en` (`en_US`)
   - `gym_otp_verification_hi` (`hi`)
2. Make sure `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `DRY_RUN=false` are configured.
3. Set `OTP_ENABLED=true` in Vercel and redeploy.
4. Admin-added inquiries in `/admin/inquiries` always skip OTP.

### Templates to Submit in Meta (English: `en_US`, Hindi: `hi`)

1. **Welcome** (`{{1}}` = Name, `{{2}}` = Gym Name): `gym_welcome_en` / `gym_welcome_hi`
2. **Trial follow-up** (`{{1}}` = Name, `{{2}}` = Gym Name): `gym_trial_followup_en` / `gym_trial_followup_hi`
3. **Expiry in 5 days** (`{{1}}` = Name, `{{2}}` = Plan, `{{3}}` = End Date, `{{4}}` = Gym Name): `gym_expiry_5_en` / `gym_expiry_5_hi`
4. **Expiry in 2 days**: `gym_expiry_2_en` / `gym_expiry_2_hi`
5. **Expiry in 1 day**: `gym_expiry_1_en` / `gym_expiry_1_hi`
6. **Due reminder** (`{{1}}` = Name, `{{2}}` = Plan, `{{3}}` = Due Amount e.g. ₹400, `{{4}}` = Gym Name): `gym_due_reminder_en` / `gym_due_reminder_hi`
7. **Payment received (UTILITY)** (`{{1}}` = Name, `{{2}}` = Amount, `{{3}}` = Date, `{{4}}` = Total, `{{5}}` = Paid, `{{6}}` = Due, `{{7}}` = Gym Name): `gym_payment_received_en` / `gym_payment_received_hi`
8. **Membership extended (UTILITY)** (`{{1}}` = Name, `{{2}}` = Days, `{{3}}` = New End Date, `{{4}}` = Gym Name): `gym_membership_extended_en` / `gym_membership_extended_hi`
9. **OTP Authentication** (optional, for `OTP_ENABLED=true`): `gym_otp_verification_en` / `gym_otp_verification_hi`

*(Manual click-to-chat message texts live in [lib/whatsapp/manual.ts](lib/whatsapp/manual.ts) and can be edited anytime with zero Meta approval.)*

---

## 4. Useful Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start local development server |
| `npm run build` | Production build |
| `npm run typecheck` | Run TypeScript type checks |
| `npm test` | Run Vitest unit & Postgres migration tests |
| `npm run create-admin` | Create or update an admin user |
| `npm run reset-admin-password` | Recover access by resetting an admin password (min 10 chars) and signing out old sessions |
| `npm run seed` | Load local test data |
| `npm run import-members -- <file> [--dry-run]` | Import members from CSV/Excel |

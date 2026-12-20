# GymSathi — Simple Gym Management Web App

A mobile-friendly bilingual (**English & Hindi**) gym management web app for small gyms in India, built with **Next.js (App Router, TypeScript)** and **Tailwind CSS**, using **Supabase strictly as a Postgres database**.

- The browser **never** talks to Supabase directly.
- All database access happens on the server with the `service_role` key.
- Row Level Security (RLS) is enabled on every table with **no public policies**, so the `anon` key can read nothing.
- Admin login, business logic, and WhatsApp reminder jobs all live inside Next.js.
- All dates use **IST (`Asia/Kolkata`)**.

---

## 1. Create the Supabase Project & Run Migrations

1. Go to [supabase.com](https://supabase.com), create a new project, and wait for it to finish starting.
2. Open **SQL Editor** in the Supabase dashboard.
3. Open [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql), copy its entire contents, paste into the SQL Editor, and click **Run**.
4. Go to **Project Settings → API** and copy:
   - **Project URL** (`SUPABASE_URL`)
   - **`service_role` secret key** (`SUPABASE_SERVICE_ROLE_KEY`) — *never put this in `NEXT_PUBLIC_` vars or client code.*

---

## 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in the values:

| Variable | Description |
| --- | --- |
| `SUPABASE_URL` | Your Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase `service_role` key (server-only) |
| `SESSION_SECRET` | Random string, **at least 32 characters** (`openssl rand -base64 48`) |
| `CRON_SECRET` | Random string protecting `/api/cron/send-reminders` (`openssl rand -hex 32`) |
| `WHATSAPP_TOKEN` | Meta Cloud API permanent token (leave blank while `DRY_RUN=true`) |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta WhatsApp Phone Number ID (leave blank while `DRY_RUN=true`) |
| `DRY_RUN` | Keep `true` while testing. Set `false` only after Meta approves your templates. |
| `GYM_NAME` | Optional display name shown in UI and WhatsApp messages (default: `GymSathi`) |
| `REMIND_DUES` | Optional, default `true`. Set `false` to skip `due_reminder` messages. |

---

## 3. Create the First Admin & Load Test Data

Run the app locally:

```bash
npm install
npm run create-admin
```

Follow the prompts for email and password (or pass `ADMIN_EMAIL` and `ADMIN_PASSWORD`).

Optionally load sample plans, inquiries, trials, and members for local testing:

```bash
npm run seed
```

Start the dev server:

```bash
npm run dev
```

Open:
- `http://localhost:3000/` — bilingual landing page
- `http://localhost:3000/inquiry` — public QR-friendly inquiry form
- `http://localhost:3000/admin` — admin panel (redirects to `/admin/login`)

---

## 4. Import Existing Members (CSV / Excel)

You can import an existing `.csv` or `.xlsx` sheet into `plans`, `people`, `memberships`, and `payments`:

1. Open [scripts/import-members.ts](scripts/import-members.ts) and update `COLUMN_MAP` at the top if your spreadsheet uses different column headers.
2. Always preview first with `--dry-run`:

```bash
npm run import-members -- ./members.xlsx --dry-run
```

3. Run the real import:

```bash
npm run import-members -- ./members.xlsx
```

---

## 5. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import the repository.
3. Add all environment variables from `.env.local` in **Project → Settings → Environment Variables**.
   - Make sure `CRON_SECRET` is set — Vercel Cron automatically sends `Authorization: Bearer <CRON_SECRET>`.
4. Click **Deploy**.
5. [vercel.json](vercel.json) registers the daily cron job:
   - Path: `/api/cron/send-reminders`
   - Schedule: `30 3 * * *` (**03:30 UTC = 09:00 AM IST daily**).

---

## 6. Set Up WhatsApp Business Cloud API (Meta)

1. Create a Meta App at [developers.facebook.com](https://developers.facebook.com) and add the **WhatsApp** product.
2. Connect your gym's WhatsApp Business phone number and generate a **permanent System User access token** (`WHATSAPP_TOKEN`).
3. Copy your **Phone Number ID** (`WHATSAPP_PHONE_NUMBER_ID`).
4. In **WhatsApp Manager → Message Templates**, submit the 12 templates below (exact names and language codes must match [lib/whatsapp/config.ts](lib/whatsapp/config.ts)).
5. After Meta approves the templates, add `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` to Vercel and set `DRY_RUN=false`.

### Templates to Submit in Meta (English: `en_US`, Hindi: `hi`)

All template names and variable orders live in one file: [lib/whatsapp/config.ts](lib/whatsapp/config.ts).

1. **Welcome** (`{{1}}` = Name, `{{2}}` = Gym Name)
   - `gym_welcome_en` (`en_US`): `Hi {{1}}, thank you for contacting {{2}}! Our team will reach out shortly to help you get started.`
   - `gym_welcome_hi` (`hi`): `नमस्ते {{1}}, {{2}} से संपर्क करने के लिए धन्यवाद! हमारी टीम जल्द ही आपसे संपर्क करेगी।`

2. **Trial follow-up** (`{{1}}` = Name, `{{2}}` = Gym Name)
   - `gym_trial_followup_en` (`en_US`): `Hi {{1}}, we hope you enjoyed your trial at {{2}}! Ready to join us as a member? Visit the front desk today.`
   - `gym_trial_followup_hi` (`hi`): `नमस्ते {{1}}, आशा है आपको {{2}} में अपना ट्रायल पसंद आया होगा! सदस्य बनने के लिए आज ही रिसेप्शन पर मिलें।`

3. **Expiry in 5 days** (`{{1}}` = Name, `{{2}}` = Plan, `{{3}}` = End Date, `{{4}}` = Gym Name)
   - `gym_expiry_5_en` (`en_US`): `Hi {{1}}, your {{2}} membership at {{4}} ends in 5 days on {{3}}. Please renew on time to keep your workouts going.`
   - `gym_expiry_5_hi` (`hi`): `नमस्ते {{1}}, {{4}} में आपकी {{2}} सदस्यता 5 दिन बाद {{3}} को समाप्त हो रही है। कृपया समय पर रिन्यू कराएँ।`

4. **Expiry in 2 days** (`{{1}}` = Name, `{{2}}` = Plan, `{{3}}` = End Date, `{{4}}` = Gym Name)
   - `gym_expiry_2_en` (`en_US`): `Hi {{1}}, reminder: your {{2}} membership at {{4}} ends in 2 days on {{3}}. Renew now to avoid interruption.`
   - `gym_expiry_2_hi` (`hi`): `नमस्ते {{1}}, रिमाइंडर: {{4}} में आपकी {{2}} सदस्यता 2 दिन बाद {{3}} को समाप्त हो रही है। कृपया जल्द रिन्यू कराएँ।`

5. **Expiry in 1 day** (`{{1}}` = Name, `{{2}}` = Plan, `{{3}}` = End Date, `{{4}}` = Gym Name)
   - `gym_expiry_1_en` (`en_US`): `Hi {{1}}, final reminder: your {{2}} membership at {{4}} ends tomorrow ({{3}}). See you at the desk to renew!`
   - `gym_expiry_1_hi` (`hi`): `नमस्ते {{1}}, अंतिम रिमाइंडर: {{4}} में आपकी {{2}} सदस्यता कल ({{3}}) समाप्त हो रही है। रिन्यू के लिए रिसेप्शन पर मिलें।`

6. **Due reminder** (`{{1}}` = Name, `{{2}}` = Plan, `{{3}}` = Due Amount e.g. ₹400, `{{4}}` = Gym Name)
   - `gym_due_reminder_en` (`en_US`): `Hi {{1}}, a gentle reminder that {{3}} is pending for your {{2}} membership at {{4}}. Thank you!`
   - `gym_due_reminder_hi` (`hi`): `नमस्ते {{1}}, {{4}} में आपकी {{2}} सदस्यता के लिए {{3}} बकाया है। कृपया जल्द भुगतान करें। धन्यवाद!`

---

## 7. Useful Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start local development server |
| `npm run build` | Production build |
| `npm run typecheck` | Run TypeScript type checks |
| `npm test` | Run Vitest unit & database migration tests |
| `npm run create-admin` | Create or update an admin user |
| `npm run seed` | Load local test data |
| `npm run import-members -- <file> [--dry-run]` | Import members from CSV/Excel |

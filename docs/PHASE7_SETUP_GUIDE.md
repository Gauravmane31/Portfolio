# Phase 7 Production Setup Guide (Supabase + Resend + Vercel)

This guide walks through connecting the real production services step by step.
Do **not** commit `.env.local` or share private keys in chat/tickets.

---

## Part 1 — Supabase Setup (Manual Account-Owner Steps)

### 1. Create a Supabase project
1. Sign in at Supabase and click **New project**.
2. Choose your organization, project name, strong database password (store in your password manager), and nearest region.
3. Wait until project provisioning finishes.

### 2. Find your Supabase URL and API keys
Open **Project Settings → API**:
- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon / public key** (publishable key) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **service_role / secret key** → `SUPABASE_SERVICE_ROLE_KEY` (**server-only — never expose publicly**)

### 3. Apply database migrations safely (Phase 7B — do NOT skip backup)
If connecting to an **existing** database:
1. Take a backup first (**Database → Backups**).
2. Inspect existing tables/rows and verify no legacy `testimonials` / `projects` URLs use non-HTTP(S) schemes before validating `NOT VALID` constraints.
3. Apply migrations **in chronological order** using either the Supabase CLI or Dashboard SQL Editor:
   - `supabase/migrations/20261219000100_baseline.sql`
   - `supabase/migrations/20261219000200_security_and_reliability.sql`
   - `supabase/migrations/20261219000300_contact_notifications.sql`
   - `supabase/migrations/20261219000400_align_admin_policy.sql`
4. With CLI (recommended):
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push --dry-run
   supabase db push
   ```

**Rollback / recovery notes:**
- Migrations are non-destructive (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `NOT VALID` constraints) and preserve existing rows.
- If a migration fails or needs reverting, restore from your pre-migration backup or reverse only the specific DDL (`DROP POLICY` / `DROP FUNCTION` / `ALTER TABLE ... DROP COLUMN`). Never run `DROP TABLE` on populated tables.

### 4. Create the admin Auth user and grant the admin role
1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter your dedicated admin email (`ADMIN_EMAIL`) and check **Auto Confirm User** (sets `email_confirmed_at`).
3. Set the server-managed claim `app_metadata.role = "admin"` on that user via the Supabase Dashboard / Admin API (never client code):
   ```json
   { "role": "admin" }
   ```
   Both `getAdminUser()` (app code) and `public.is_portfolio_admin()` (SQL RLS) require this claim.

### 5. Disable public sign-ups
Open **Authentication → Providers → Email** (and **Settings → Auth**):
- Turn **OFF** "Allow new users to sign up" (and disable anonymous sign-ins).
- The app also passes `shouldCreateUser: false` on magic-link requests.

### 6. Configure Site URL and Redirect URLs
Open **Authentication → URL Configuration**:
- **Site URL**: Your exact HTTPS production origin (no trailing slash), matching `NEXT_PUBLIC_SITE_URL`.
- **Redirect URLs**: Add only exact callback URLs (no wildcards):
  - `https://<your-production-domain>/auth/callback`
  - `http://localhost:3000/auth/callback` *(only if testing locally)*

---

## Part 2 — Resend Email Setup (Manual Account-Owner Steps)

### 7. Create a Resend account & add your sending domain
1. Sign up/in at Resend.
2. Go to **Domains → Add Domain** and enter a domain (or subdomain) that you control.

### 8. Publish the exact DNS records provided by Resend
At your DNS provider, create **exactly** the records shown in your Resend domain screen (do not invent values):
- **DKIM** (`TXT` record(s) under `_domainkey`)
- **SPF** (`TXT` / `MX` return-path records)
- **DMARC** (recommended `TXT` record at `_dmarc`)

Click **Verify DNS Records** in Resend and wait until status shows **Verified**.

### 9. Create a Resend API key
1. Go to **API Keys → Create API Key** (restrict permission to **Sending access** scoped to your verified domain if available).
2. Store it securely as `RESEND_API_KEY` (**server-only**).
3. Set `CONTACT_FROM_EMAIL` to a sender address on your verified domain (e.g. `Portfolio <no-reply@your-verified-domain>`).
4. Set `CONTACT_NOTIFICATION_EMAIL` to the inbox where you want enquiries delivered.

---

## Part 3 — Vercel Deployment Setup (Manual Account-Owner Steps)

### 10. Prepare the Vercel project & domain
1. Import this repository into Vercel.
2. **Important:** Set **Root Directory** to `portfolio` (Next.js app lives in the `portfolio/` subdirectory).
3. Framework Preset: **Next.js** (Build command: `npm run build`, Install command: `npm install`, Output: default).
4. **Node.js Version**: Select **20.x** or **22.x** (`resend` v6 requires `node >= 20`).
5. Add your production custom domain under **Settings → Domains** and wait for HTTPS certificate issuance.

### 11. Configure Production Environment Variables
Add these under **Settings → Environment Variables** (Production scope):

| Variable | Visibility | Source |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | Your exact HTTPS production domain (no trailing slash) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase → Project Settings → API → anon/public key |
| `NEXT_PUBLIC_GA_ID` *(optional)* | Public | Google Analytics 4 measurement ID (`G-...`), omit if unused |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Supabase → Project Settings → API → service_role key |
| `ADMIN_EMAIL` | **Server-only** | Your confirmed Supabase admin Auth user email |
| `RATE_LIMIT_SALT` | **Server-only** | Long random secret string generated locally (e.g., 32+ random bytes) |
| `RESEND_API_KEY` | **Server-only** | Resend → API Keys (Sending access) |
| `CONTACT_FROM_EMAIL` | **Server-only** | Sender address on your verified Resend domain |
| `CONTACT_NOTIFICATION_EMAIL` | **Server-only** | Owner inbox for contact notifications |

> **Never** place `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ADMIN_EMAIL`, `RATE_LIMIT_SALT`, `CONTACT_FROM_EMAIL`, or `CONTACT_NOTIFICATION_EMAIL` in any `NEXT_PUBLIC_*` variable.

---

## Part 4 — Phase 7B Live Verification Checklist (After Deploying)

1. Confirm `GET /`, `/projects/*`, `/work/shree-balaji-bhel`, `/images/resume/Gaurav_mane_CSE1.pdf`, `/sitemap.xml`, and `/robots.txt` return HTTP `200` with HTTPS canonicals and zero `localhost`/`example.com` URLs.
2. Confirm HTTP security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) are present and browser console shows zero CSP violations.
3. Submit **one real test enquiry** via `/#contact` and verify:
   - Row inserted in `public.contact_messages` with `status = 'new'` and `submission_hash`.
   - Owner notification received (with `replyTo` set to visitor email).
   - Visitor acknowledgement received (no admin links/internal details).
   - `email_delivery_status = 'sent'`, `owner_notified_at`, and `visitor_ack_at` recorded.
   - Re-submitting the identical message is rejected as a duplicate (no second email).
4. Sign in to `/admin` via magic link and test marking the message `read` → `replied` → `archived`, then delete the test row.
5. Verify an anonymous request cannot read `public.contact_messages` or call `public.consume_rate_limit`.
6. Submit `https://<your-domain>/sitemap.xml` in Google Search Console.

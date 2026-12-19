# Supabase Migrations & Security Setup

The versioned migrations in `supabase/migrations/` are the canonical source of truth.
Do **not** apply `supabase/schema.sql` directly on new setups — it is kept only as a historical reference pointing here.

## Migration Files

1. `20261219000100_baseline.sql` — Safe baseline matching the original tables (`contact_messages`, `testimonials`, `projects`, `profiles`) with RLS enabled.
2. `20261219000200_security_and_reliability.sql` — Incremental, non-destructive hardening:
   - Adds `public.is_portfolio_admin()` (fail-closed, checks `app_metadata.role = 'admin'`).
   - Adds `public.rate_limits` (service-role only) and atomic `public.consume_rate_limit(...)` RPC.
   - Adds `status`, `read_at`, `submission_hash`, `email` length check (`NOT VALID` safe guard), and indexes on `contact_messages`.
   - Removes direct `anon`/`authenticated` `INSERT` policy on `contact_messages`.
   - Adds length/URL checks and `(approved, created_at desc)` index on `testimonials`.
   - Adds `updated_at` trigger and URL checks on `projects`.
   - Hardens `storage.buckets` (`portfolio-media`) to 5 MB max and JPEG/PNG/WebP/AVIF only.
3. `20261219000300_contact_notifications.sql` — Adds email delivery tracking columns (`owner_notified_at`, `visitor_ack_at`, `email_delivery_status`) on `contact_messages`.
4. `20261219000400_align_admin_policy.sql` — Aligns `public.is_portfolio_admin()` with `getAdminUser()` by additionally blocking anonymous Supabase users (`is_anonymous = false`).

## Resend Domain Verification & DNS Setup (Phase 5C)

1. Create an API key in the Resend Dashboard and set `RESEND_API_KEY` (server-only env var).
2. Add and verify your sending domain (e.g. a domain you own or subdomain like `mail.yourdomain`) in Resend → **Domains**.
3. Add the DNS records Resend provides at your DNS host:
   - **DKIM** (`TXT` record(s) under `_domainkey`)
   - **SPF** (`TXT` / `MX` return-path records for your bounce subdomain)
   - **DMARC** (recommended `TXT` record at `_dmarc`, e.g. `v=DMARC1; p=none;` to start, then tighten)
4. Set `CONTACT_FROM_EMAIL` to an address on that verified domain (e.g. `Portfolio <contact@your-verified-domain>`).
5. Set `CONTACT_NOTIFICATION_EMAIL` to the owner inbox where enquiries should be delivered.
6. Never use visitor-provided email addresses as the `From` sender — the app uses `replyTo` instead.

> Note: `public.profiles` is unused in the current codebase and preserved only to avoid destructive drops.
> Note: `portfolio-media` currently has no admin upload UI. Keep it deferred unless you plan to upload images to Supabase Storage.

## Pre-Migration Checks

Before applying `20261219000200_security_and_reliability.sql` to a live database:

1. Back up your Supabase database via Dashboard → Database → Backups.
2. Confirm existing `testimonials` and `projects` rows do not contain non-HTTP(S) URLs if you later run `ALTER TABLE ... VALIDATE CONSTRAINT`.
3. Confirm whether `contact_messages` already exists and holds records (the migration uses `ADD COLUMN IF NOT EXISTS` and `NOT VALID` constraints so existing data is preserved).

## Applying Migrations Safely

Using Supabase CLI (linked to your project):

```bash
supabase db push --dry-run
supabase db push
```

Or run each file in order inside the Supabase Dashboard SQL Editor.

## Required Manual Supabase Dashboard Configuration

1. **Grant administrator role claim** (required for `is_portfolio_admin()` RLS policies):
   Use the Supabase Admin API / Dashboard (never client code) to set `app_metadata` on your verified admin Auth user:
   ```json
   { "role": "admin" }
   ```
   Until set, `is_portfolio_admin()` intentionally fails closed (`false`).
2. **Auth Redirect URLs** (Authentication → URL Configuration):
   - Set **Site URL** to your exact production origin (`https://...`, matching `NEXT_PUBLIC_SITE_URL`).
   - Add only exact callback URLs (e.g. `https://your-real-domain/auth/callback` and `http://localhost:3000/auth/callback` for local dev). Avoid wildcard patterns.
3. **Disable public sign-ups** (Authentication → Providers → Email):
   - Disable anonymous sign-ups / public user creation (the app already sets `shouldCreateUser: false`).
4. **Environment variables** (in hosting & local `.env.local` — never commit):
   - `NEXT_PUBLIC_SITE_URL` — exact HTTPS production origin (no trailing slash).
   - `NEXT_PUBLIC_SUPABASE_URL` — project URL.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — public anon/publishable key.
   - `SUPABASE_SERVICE_ROLE_KEY` — server-only secret key.
   - `ADMIN_EMAIL` — your verified admin email (consider using a dedicated address separate from the public contact email).
   - `RATE_LIMIT_SALT` — optional random server-only secret string for hashing IP rate-limit keys.
5. **Cleanup (optional)**: Periodically prune stale rows from `public.rate_limits` older than 24 hours via a scheduled SQL job (`pg_cron`).

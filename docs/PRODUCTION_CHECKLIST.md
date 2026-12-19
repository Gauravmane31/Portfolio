# Production Readiness Checklist (Phase 6 → Phase 7)

## 1. Environment Variables

Configure these in your hosting environment (e.g., Vercel) and local `.env.local` (never commit secrets).

### Public (safe for browser bundle)
- `NEXT_PUBLIC_SITE_URL` — Exact HTTPS production origin, no trailing slash (e.g. `https://yourdomain.dev`). Drives `metadataBase`, canonical URLs, `sitemap.xml`, `robots.txt` sitemap directive, and auth redirects.
- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL (`https://<project>.supabase.co`).
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public anon/publishable key.
- `NEXT_PUBLIC_GA_ID` *(optional)* — Validated against `/^(G|AW|GT|DC)-[A-Z0-9-]+$/i`. Leave empty if not using GA4.

### Server-only (NEVER prefix with `NEXT_PUBLIC_`)
- `SUPABASE_SERVICE_ROLE_KEY` — Service-role secret key (used exclusively inside `server-only` code).
- `ADMIN_EMAIL` — Verified administrator email allowed to request magic links.
- `RATE_LIMIT_SALT` — Random secret string used when SHA-256 hashing rate-limit client identifiers.
- `RESEND_API_KEY` — Resend transactional email API key.
- `CONTACT_FROM_EMAIL` — Verified sender on your Resend domain (e.g. `Portfolio <contact@yourdomain>`).
- `CONTACT_NOTIFICATION_EMAIL` — Owner inbox for new contact enquiries.

## 2. Unified Admin Authorization Policy (Phase 6)

Application (`src/lib/supabase/server.ts`) and SQL (`public.is_portfolio_admin()`) enforce the **exact same** rule:
1. Authenticated non-anonymous Supabase user (`auth.role() = 'authenticated'`, `is_anonymous = false`).
2. Confirmed email (`email_confirmed_at` present).
3. Server-managed claim: `app_metadata.role === 'admin'`.

Set this via Supabase Admin API / Dashboard (never client code) on your admin user account.

## 3. Supabase & Resend Setup (Phase 7)

1. Back up live database, then run migrations in order (`supabase/migrations/20261219000100_*` → `000400_*`).
2. Configure Auth **Site URL** and exact **Redirect URLs** (`https://<domain>/auth/callback`) — no wildcards.
3. Disable public sign-ups in Supabase Auth.
4. Grant `app_metadata: { "role": "admin" }` on your verified admin user.
5. Verify your sending domain in Resend (DKIM, SPF, DMARC DNS records) before setting `CONTACT_FROM_EMAIL`.
6. Send one real test submission end-to-end and verify DB persistence, owner notification, visitor acknowledgement, and `/admin` status updates.

## 4. Google Search Console Readiness

1. Add your production property (DNS TXT **Domain property** recommended).
2. Deploy with `NEXT_PUBLIC_SITE_URL` set so `metadataBase`, canonicals, `sitemap.xml`, and `robots.txt` sitemap link resolve cleanly.
3. Submit `https://<domain>/sitemap.xml` under **Sitemaps**.
4. Use **URL Inspection** on `/`, `/projects/skill-lens`, `/projects/resume-screening-ranking`, `/projects/forgesim`, and `/work/shree-balaji-bhel` to confirm indexability and canonical tags.
5. Validate JSON-LD (`Person`, `WebSite`, `SoftwareSourceCode`, `CreativeWork`) with Google's Rich Results Test.
6. Confirm `/admin` returns `noindex, nofollow` and stays disallowed in `robots.txt`.

## 5. Analytics, Monitoring & Privacy Notes

- **Vercel Analytics**: Already installed and mounted once in `layout.tsx` (cookie-less, privacy-friendly page-view telemetry; no personal message data collected).
- **Vercel Speed Insights**: Not added to `package.json` in Phase 6 because npm resolves its optional `@sveltejs/kit`/`nuxt` peers against `vite@8`, conflicting with this repo's `vite@5.4.21` (Vitest 2). Enable Speed Insights in a later upgrade to Vitest 4 / Vite 7+ rather than forcing `--legacy-peer-deps`.
- **GA4** (`NEXT_PUBLIC_GA_ID`): Optional and inactive unless explicitly set (strictly validated against `/^(G|AW|GT|DC)-[A-Z0-9-]+$/i`). If enabled, review cookie/consent requirements for your target jurisdictions (e.g., GDPR/ePrivacy).
- **Error monitoring**: `src/lib/monitoring/errorReporter.ts` scrubs emails, bearer tokens, passwords, API keys, and message bodies before logging from `error.tsx` and `global-error.tsx`. Full `@sentry/nextjs` integration was deferred until a real Sentry DSN/org exists to avoid unnecessary bundle weight and unverified SDK wiring.

## 6. CSP Note (Next.js 14 Static Pages)

- Production CSP omits `'unsafe-eval'` and blocks framing (`frame-ancestors 'none'`), plugins (`object-src 'none'`), and unsafe origins.
- `img-src` includes `data:` because `WaterRipple.tsx` injects live PNG displacement maps via `<feImage href="data:image/png;base64,...">`.
- `script-src` retains `'unsafe-inline'` because Next.js 14 statically generated (SSG) pages emit inline hydration scripts; removing it requires switching every page to dynamic per-request nonce middleware (disabling static CDN caching).

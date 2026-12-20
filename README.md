# Gaurav Mane — Developer Portfolio

A production-ready personal portfolio built with **Next.js 14 (App Router)**, **React 18**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + RLS)**, and **Resend**. It combines an underwater-inspired interactive UI and adaptive rendering engine with dedicated project case studies, resume download, a hardened contact pipeline, and a protected admin dashboard.

**Live Site:** [gaurav-mane-portfolio.vercel.app](https://gaurav-mane-portfolio.vercel.app/)  
**Repository:** [github.com/Gauravmane31/Portfolio](https://github.com/Gauravmane31/Portfolio)

![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![Resend](https://img.shields.io/badge/Resend-Email-000000)
![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?logo=vercel&logoColor=white)

---

## Live Preview

Visit the deployed portfolio at **[https://gaurav-mane-portfolio.vercel.app/](https://gaurav-mane-portfolio.vercel.app/)**.

Public routes:
- `/` — Full single-page portfolio (11 sections)
- `/projects/skill-lens` — Skill Lens case study
- `/projects/resume-screening-ranking` — AI Resume Screening case study
- `/projects/forgesim` — ForgeSim case study
- `/work/shree-balaji-bhel` — Shree Balaji Bhel freelance showcase
- `/admin` — Protected admin dashboard (`noindex, nofollow`, magic-link sign-in)
- `/robots.txt` & `/sitemap.xml` — Dynamic SEO endpoints

---

## Key Features

- **11 structured portfolio sections:** Home/Hero, About Me, Technical Skills, Featured Projects, Experience / Client Work, Education, Achievements & Profiles, Leadership & Community, Photo Gallery, Testimonials, and Contact.
- **Underwater visual identity & animations:** Interactive water-ripple refraction (`WaterRipple`), animated background (`Background`), custom cursor on fine-pointer devices (`CustomCursor`), Framer Motion transitions, and `prefers-reduced-motion` support.
- **Adaptive Rendering System:** Detects device capabilities and runtime frame performance to switch between `high`, `balanced`, `lite`, and `fallback` presets (with user-override controls in `PerformanceSettings`, persisted under `localStorage`).
- **Project case studies & media lightbox:** Dynamic routes for software projects and freelance work, architecture breakdowns, responsive previews, and keyboard-accessible image lightbox (`Escape` to close).
- **Resume download:** Serves the canonical PDF at `/images/resume/Gaurav_mane_CSE1.pdf` directly from the Hero CTA.
- **Hardened contact pipeline:** Client- and server-side validation, honeypot filtering, database-backed atomic rate limiting, duplicate-submission detection, save-first Supabase storage, and independent owner/visitor Resend notifications.
- **Protected admin dashboard (`/admin`):** Passwordless Supabase magic-link authentication restricted to verified, non-anonymous users with `app_metadata.role === 'admin'`; supports status filtering (`all`, `new`, `read`, `replied`, `archived`), confirmed deletion, testimonials moderation, and project link/media overrides.
- **SEO & analytics:** Dynamic `metadataBase`, canonical URLs, Open Graph / Twitter cards, dynamic `/opengraph-image`, JSON-LD (`Person`, `WebSite`, `SoftwareSourceCode`, `CreativeWork`), `sitemap.xml`, `robots.txt`, Vercel Analytics, and optional GA4 support.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| **UI & Motion** | Framer Motion, Lucide React, Fontsource (`Inter`, `JetBrains Mono`) |
| **Backend / Server** | Next.js Server Actions (`src/app/actions/`), Route Handlers (`src/app/auth/callback/route.ts`), `server-only` |
| **Database & Storage** | Supabase PostgreSQL with Row Level Security (RLS), atomic RPC rate limiting, Storage bucket (`portfolio-media`) |
| **Auth & Security** | Supabase Auth (magic-link OTP, `@supabase/ssr` HTTP-only cookies), CSP & HSTS headers, `server-only` service-role isolation |
| **Email** | Resend SDK (`resend` v6) with idempotency keys and bounded retries |
| **Testing** | Vitest, React Testing Library, `jsdom`, Playwright |
| **Deployment & CI/CD** | Vercel (Git integration), Vercel Analytics, GitHub Actions (Node 22) |

---

## Application Architecture

Static portfolio content lives in `src/data/portfolio.ts` as the single source of truth, while Supabase supplies dynamic runtime data (contact messages, approved testimonials, and optional project link/image overrides). Public pages use Static Site Generation / ISR (`revalidate = 60`), while `/admin` and `/auth/callback` are dynamic server-rendered routes (`force-dynamic`).

```mermaid
flowchart LR
  Visitor["Visitor Browser"] --> NextApp["Next.js 14 App Router (Vercel)"]
  Admin["Admin Browser"] --> NextApp
  NextApp -->|"Static / ISR Reads (anon key, RLS)"| SupabaseDB["Supabase PostgreSQL"]
  NextApp -->|"Contact & Admin Server Actions (service_role, server-only)"| SupabaseDB
  NextApp -->|"Magic-Link Auth (@supabase/ssr cookies)"| SupabaseAuth["Supabase Auth"]
  NextApp -->|"Owner & Visitor Emails (idempotency keys)"| Resend["Resend API"]
```

Key architectural boundaries:
- **`src/app/page.tsx` & case-study routes:** Server Components that fetch public data via the stateless anon client (`getPublicClient()`), subject to RLS.
- **`src/components/`:** Client Components isolated to interactivity (animations, adaptive rendering, lightbox, contact form, admin message panel).
- **`src/app/actions/contact.ts` & `src/app/actions/admin.ts`:** Server Actions enforcing validation, rate limits, and admin authorization independently before touching the `server-only` service-role client (`getAdminClient()`).
- **`src/lib/supabase/server.ts`:** Cookie-aware auth client and `getAdminUser()` implementing the unified admin policy aligned with SQL `public.is_portfolio_admin()`.

---

## Project Structure

```text
.
├── .github/workflows/ci.yml      # Lint, build, unit tests, and desktop Playwright CI
├── docs/                         # Production checklist and Phase 7 setup guide
├── e2e/home.spec.ts              # Playwright E2E smoke tests
├── public/images/
│   ├── projects/                 # Case-study screenshots
│   └── resume/Gaurav_mane_CSE1.pdf
├── src/
│   ├── __tests__/                # Vitest unit & component tests (10 files)
│   ├── app/
│   │   ├── actions/              # Server Actions (contact.ts, admin.ts)
│   │   ├── admin/page.tsx        # Protected admin dashboard
│   │   ├── auth/callback/route.ts# Magic-link PKCE code exchange
│   │   ├── projects/[slug]/      # Project case-study pages
│   │   ├── work/shree-balaji-bhel/
│   │   ├── layout.tsx, page.tsx, robots.ts, sitemap.ts, opengraph-image.tsx
│   ├── components/
│   │   ├── adaptive/             # AdaptiveRenderingProvider & quality controls
│   │   ├── admin/                # AdminMessagesPanel (status updates & confirmed delete)
│   │   ├── gallery/, leadership/, projects/, ui/, visuals/
│   │   └── Hero.tsx, WaterRipple.tsx, Background.tsx, ContactForm.tsx, ...
│   ├── data/                     # Static content source (portfolio.ts, gallery.ts)
│   └── lib/
│       ├── adaptive/             # Capability detection, presets & frame monitor
│       ├── email/contactEmails.ts# Independent owner & visitor Resend templates
│       ├── monitoring/           # Scrubbed client error reporting
│       ├── supabase/             # anon, server auth, service-role, and security helpers
│       └── data.ts, seo.ts, validation.ts
├── supabase/
│   ├── migrations/               # Versioned, non-destructive SQL migrations (000100–000400)
│   └── README.md                 # Migration and Supabase setup guide
├── next.config.mjs               # Security headers, CSP, and Supabase image patterns
├── playwright.config.ts
└── vitest.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js `22.x`** recommended (matches CI; `resend` v6 requires `>= 20`, and `@supabase/supabase-js` v2.120+ specifies `>= 22`).
- **npm**
- A **Supabase** project (optional for purely static browsing, required for contact submissions, testimonials, and `/admin`).
- A **Resend** API key (optional; emails are cleanly skipped when unconfigured).

### Installation & Local Development

```bash
git clone https://github.com/Gauravmane31/Portfolio.git
cd Portfolio
npm install
cp .env.example .env.local
# Populate .env.local with your own development values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build (includes type checking) |
| `npm start` | Serve the production build locally |
| `npm run lint` | Run ESLint (`next lint`) |
| `npx tsc --noEmit` | Run standalone TypeScript validation |
| `npm test` | Run Vitest unit and component tests (`vitest run`) |
| `npm run test:e2e` | Run Playwright end-to-end tests (`desktop` and `mobile`) |
| `npm run format` | Format files with Prettier |

---

## Environment Variables

Configure these in `.env.local` for local development and in Vercel Project Settings for production. **Never prefix server-only variables with `NEXT_PUBLIC_`.**

| Variable | Required | Scope | Where Used | Purpose |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Public | `src/lib/seo.ts`, `sitemap.ts`, `robots.ts`, `security.ts` | Exact HTTPS production origin (no trailing slash) for canonicals, sitemap, OG URLs, and auth redirects |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (DB/auth) | Public | `client.ts`, `server.ts`, `admin.ts`, `next.config.mjs` | Supabase project URL and CSP `connect-src` allowlist |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes (DB/auth) | Public | `src/lib/supabase/client.ts`, `server.ts` | Public anon/publishable key subject to RLS |
| `NEXT_PUBLIC_GA_ID` | Optional | Public | `src/app/layout.tsx` | Optional GA4 measurement ID (strictly validated against `/^(G\|AW\|GT\|DC)-[A-Z0-9-]+$/i`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (writes) | **Server-only** | `src/lib/supabase/admin.ts` | Service-role/secret key for server-side contact inserts, rate limiting, and authorized admin actions |
| `ADMIN_EMAIL` | Yes (admin) | **Server-only** | `src/app/actions/admin.ts` | Verified administrator email permitted to request magic-link OTPs |
| `RATE_LIMIT_SALT` | Recommended | **Server-only** | `src/lib/supabase/security.ts` | Salt for SHA-256 hashing of client IPs and emails before rate-limit storage |
| `RESEND_API_KEY` | Optional | **Server-only** | `src/lib/email/contactEmails.ts` | Resend API key for transactional contact emails |
| `CONTACT_FROM_EMAIL` | Optional | **Server-only** | `src/lib/email/contactEmails.ts` | Verified sender address (or Resend onboarding sender for testing) |
| `CONTACT_NOTIFICATION_EMAIL` | Optional | **Server-only** | `src/lib/email/contactEmails.ts` | Owner inbox that receives new enquiry notifications |

---

## Contact Form Workflow

1. **Honeypot & client-side validation:** Hidden `website` field silently absorbs bots; native HTML5 constraints validate required fields and email format.
2. **Server-side validation & sanitization:** `validateContact()` strips control characters/angle brackets, trims, lowercases email, and enforces length limits.
3. **Atomic DB-backed rate limiting:** Calls Postgres RPC `consume_rate_limit` with SHA-256 hashed IP (`5` requests / 10 min) and hashed email (`3` requests / 10 min). Fails closed on RPC errors.
4. **Duplicate detection:** Computes a normalized `submission_hash` and blocks identical submissions within the active 10-minute window.
5. **Save-first persistence:** Inserts the enquiry into `public.contact_messages` (`status: 'new'`) **before** attempting email delivery.
6. **Independent email dispatch:** Sends two separate templates concurrently via `Promise.all` using deterministic idempotency keys (`contact-<id>-owner`, `contact-<id>-visitor`):
   - **Owner notification:** Full enquiry details, UTC/ISO timestamp, `replyTo` set to the visitor's email, and an `Open Admin Dashboard` link.
   - **Visitor acknowledgement:** Friendly confirmation strictly typed to receive only the visitor's escaped name and public portfolio URL — never message bodies, emails, IDs, delivery status, or `/admin` links.
7. **Retry & delivery tracking:** Transient failures (`429`, `5xx`, network/timeout) retry up to 2 attempts with 250 ms exponential backoff and an 8 s timeout; permanent errors (`4xx`) do not retry. Records `email_delivery_status` (`sent`, `partial`, `failed`, `skipped`), `owner_notified_at`, and `visitor_ack_at`.

> **Important:** Database persistence and email delivery are decoupled. If email sending fails or is unconfigured, the enquiry remains safely saved in Supabase and the visitor still sees a success confirmation. Note that when using Resend's onboarding test sender (`onboarding@resend.dev`) without a verified custom sending domain, Resend only delivers to the account's verified email address; acknowledgements to arbitrary external visitors will be rejected (`email_delivery_status = 'partial'`) without affecting stored submissions.

---

## Security

- **Server-only secret isolation:** `admin.ts`, `server.ts`, `security.ts`, and `contactEmails.ts` import `'server-only'`; no secret keys enter client bundles.
- **Unified admin authorization:** Both TypeScript `getAdminUser()` and SQL `public.is_portfolio_admin()` require an authenticated, non-anonymous user with confirmed email (checked in app code) and server-managed `app_metadata.role === 'admin'`.
- **Supabase RLS:** Direct anonymous reads/updates/deletes on `contact_messages` and execution of `consume_rate_limit` are blocked; public clients can only read approved testimonials and project metadata.
- **Security headers (`next.config.mjs`):** Production CSP (omits `'unsafe-eval'`), `Strict-Transport-Security` (2 years, `includeSubDomains`, `preload`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Safe auth redirects & cookies:** Magic-link redirects derive strictly from `NEXT_PUBLIC_SITE_URL` (HTTPS required in production; ignores spoofed `Origin`/`Host` headers). Auth cookies use `httpOnly`, `sameSite: 'lax'`, and `secure` in production.
- **Safe mutations & logging:** Admin message actions validate UUIDs and allowed statuses (`new`, `read`, `replied`, `archived`), verify affected row counts via `.select()`, and require inline UI confirmation before deletion. Server logs record error codes/names without credentials, raw IPs, or message bodies.

---

## Testing & Quality Assurance

- **Unit & component tests (Vitest + Testing Library, `src/__tests__/`):** Covers validation, URL/slug/UUID guards, Supabase security & rate-limit fail-closed behavior, admin message actions and confirmation UI, email escaping/templates/retries/idempotency, SEO/sitemap rules, error scrubbing, adaptive rendering manager/components, and contact form rendering.
- **End-to-end tests (Playwright, `e2e/home.spec.ts`):** Verifies Hero heading, all 11 sections in order, empty testimonials state, project case-study navigation, and client-side contact email validation.
- **Static checks:** `npx tsc --noEmit` (strict TypeScript) and `npm run lint` (ESLint with `eslint-config-next` and Prettier config).
- **CI workflow (`.github/workflows/ci.yml`):** Runs `npm ci`, `npm run lint`, `npm run build`, `npm test`, and `npx playwright test --project=desktop` on every push and pull request under Node 22.

---

## Deployment

1. **Hosting:** Connected to Vercel via GitHub integration; pushes to `main` deploy automatically to production.
2. **Database migrations:** Apply the versioned SQL files in `supabase/migrations/` in chronological order (`000100` → `000400`) via Supabase CLI or SQL Editor. See [supabase/README.md](supabase/README.md) and [docs/PHASE7_SETUP_GUIDE.md](docs/PHASE7_SETUP_GUIDE.md).
3. **Production checklist:** Configure all required environment variables in Vercel (Production scope), set Node.js runtime to `22.x`, configure exact Supabase Auth redirect URLs (`https://<domain>/auth/callback`), disable public sign-ups, and grant `app_metadata: { "role": "admin" }` on the verified admin user.

---

## Roadmap

- Add dedicated benchmark/terminal screenshots for `public/images/projects/forgesim/` and real event photos for the Photo Gallery and Leadership sections.
- Optimize large static images in `public/images/` (WebP/AVIF compression) to reduce payload size.
- Add mobile Playwright execution (`--project=mobile`) to `.github/workflows/ci.yml`.
- Add verified live deployment URLs for AI Resume Screening and Shree Balaji Bhel once available.

---

## Author

**Gaurav Amol Mane**  
B.Tech Computer Science & Engineering, Walchand College of Engineering, Sangli

- Portfolio: [gaurav-mane-portfolio.vercel.app](https://gaurav-mane-portfolio.vercel.app/)
- GitHub: [github.com/Gauravmane31](https://github.com/Gauravmane31)
- LinkedIn: [linkedin.com/in/gaurav-mane19](https://www.linkedin.com/in/gaurav-mane19/)
- Codolio: [codolio.com/profile/GauravMane19](https://codolio.com/profile/GauravMane19)

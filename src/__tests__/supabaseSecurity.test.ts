import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
const mockRevalidatePath = vi.fn();
const mockHeaders = new Map<string, string>();

vi.mock('next/navigation', () => ({ redirect: (url: string) => mockRedirect(url) }));
vi.mock('next/cache', () => ({ revalidatePath: (p: string) => mockRevalidatePath(p) }));
vi.mock('next/headers', () => ({
  headers: () => ({ get: (k: string) => mockHeaders.get(k.toLowerCase()) ?? null }),
  cookies: () => ({ getAll: () => [], set: vi.fn() }),
}));

const mockAdminClientRef: { current: unknown } = { current: null };
const mockAuthClientRef: { current: unknown } = { current: null };
const mockSendNotifications = vi.fn().mockResolvedValue({
  status: 'sent',
  ownerSent: true,
  visitorSent: true,
  ownerNotifiedAt: '2026-12-19T12:00:00.000Z',
  visitorAckAt: '2026-12-19T12:00:00.000Z',
});
vi.mock('@/lib/email/contactEmails', () => ({
  sendContactNotifications: (...args: unknown[]) => mockSendNotifications(...args),
}));

vi.mock('@/lib/supabase/admin', () => ({
  getAdminClient: () => mockAdminClientRef.current,
}));
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => mockAuthClientRef.current,
}));

import {
  isValidContactStatus,
  isValidSlug,
  validateSafeUrl,
} from '@/lib/validation';
import {
  consumeRateLimit,
  getHashedClientIp,
  getSafeAuthRedirectUrl,
  hashContactSubmission,
} from '@/lib/supabase/security';
import { getAdminUser } from '@/lib/supabase/server';
import { sendContact } from '@/app/actions/contact';
import { addTestimonial, sendMagicLink, upsertProject } from '@/app/actions/admin';
import { GET as authCallbackGet } from '@/app/auth/callback/route';

function makeForm(entries: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

describe('Strict URL, slug, and status validation', () => {
  it('accepts safe http/https URLs and optional relative paths', () => {
    expect(validateSafeUrl('https://github.com/Gauravmane31/ForgeSim')).toBe(
      'https://github.com/Gauravmane31/ForgeSim',
    );
    expect(validateSafeUrl('http://localhost:3000/test')).toBe('http://localhost:3000/test');
    expect(validateSafeUrl('/images/profile.jpeg', { allowRelative: true })).toBe(
      '/images/profile.jpeg',
    );
    expect(validateSafeUrl('/images/profile.jpeg', { allowRelative: false })).toBeNull();
  });

  it('rejects javascript:, data:, file:, vbscript:, protocol-relative, and malformed URLs', () => {
    const unsafe = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'file:///etc/passwd',
      'vbscript:msgbox(1)',
      '//evil.example/payload.png',
      'not a url',
      '',
    ];
    for (const u of unsafe) {
      expect(validateSafeUrl(u, { allowRelative: true })).toBeNull();
    }
  });

  it('validates slugs and contact statuses', () => {
    expect(isValidSlug('skill-lens')).toBe(true);
    expect(isValidSlug('Bad Slug!')).toBe(false);
    expect(isValidSlug('../admin')).toBe(false);
    expect(isValidContactStatus('new')).toBe(true);
    expect(isValidContactStatus('replied')).toBe(true);
    expect(isValidContactStatus('deleted')).toBe(false);
  });
});

describe('Magic-link redirect validation & rate-limit helpers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    mockHeaders.clear();
  });

  it('enforces HTTPS in production and allows localhost HTTP only in development', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://portfolio.dev');
    expect(getSafeAuthRedirectUrl('/auth/callback', 'production')).toBe(
      'https://portfolio.dev/auth/callback',
    );

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://portfolio.dev');
    expect(getSafeAuthRedirectUrl('/auth/callback', 'production')).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000');
    expect(getSafeAuthRedirectUrl('/auth/callback', 'development')).toBe(
      'http://localhost:3000/auth/callback',
    );
    expect(getSafeAuthRedirectUrl('/auth/callback', 'production')).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com');
    expect(getSafeAuthRedirectUrl('/auth/callback', 'production')).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    expect(getSafeAuthRedirectUrl('/auth/callback', 'production')).toBeNull();
  });

  it('hashes client IP without storing raw IP value', () => {
    const h = { get: (k: string) => (k === 'x-real-ip' ? '203.0.113.42' : null) };
    const hashed = getHashedClientIp(h);
    expect(hashed).toMatch(/^[a-f0-9]{64}$/);
    expect(hashed).not.toContain('203.0.113.42');
  });

  it('fails closed when consume_rate_limit RPC errors or returns unexpected data', async () => {
    const errorDb = { rpc: vi.fn().mockResolvedValue({ data: null, error: { message: 'db down' } }) };
    const res1 = await consumeRateLimit(errorDb as never, 'test', 'a'.repeat(32), 5, 60);
    expect(res1.allowed).toBe(false);
    expect(res1.error).toBe('db down');

    const badPayloadDb = { rpc: vi.fn().mockResolvedValue({ data: [], error: null }) };
    const res2 = await consumeRateLimit(badPayloadDb as never, 'test', 'a'.repeat(32), 5, 60);
    expect(res2.allowed).toBe(false);

    const okDb = { rpc: vi.fn().mockResolvedValue({ data: [{ allowed: true, remaining: 4 }], error: null }) };
    const res3 = await consumeRateLimit(okDb as never, 'test', 'a'.repeat(32), 5, 60);
    expect(res3).toEqual({ allowed: true, remaining: 4 });
  });
});

describe('Contact Server Action reliability & security', () => {
  beforeEach(() => {
    mockHeaders.clear();
    mockHeaders.set('x-real-ip', '198.51.100.1');
    mockAdminClientRef.current = null;
  });

  it('blocks duplicate submissions and fails closed on rate-limit errors', async () => {
    const valid = makeForm({
      name: 'Ada Lovelace',
      email: 'ada@analytical.org',
      subject: 'Project Inquiry',
      message: 'Hello, I would like to discuss a software project.',
    });

    // Rate-limit RPC error fails closed safely (no silent bypass).
    mockAdminClientRef.current = {
      rpc: vi.fn().mockResolvedValue({ data: null, error: { message: 'rpc failed' } }),
    };
    const rErr = await sendContact({ status: 'idle', message: '' }, valid);
    expect(rErr.status).toBe('error');
    expect(rErr.message).not.toContain('rpc failed');

    // Duplicate detection returns friendly error and avoids second insert.
    const insertSpy = vi.fn();
    mockAdminClientRef.current = {
      rpc: vi.fn().mockResolvedValue({ data: [{ allowed: true, remaining: 2 }], error: null }),
      from: vi.fn().mockReturnValue({
        select: () => ({
          eq: () => ({
            gte: () => ({
              limit: vi.fn().mockResolvedValue({ data: [{ id: 'existing' }], error: null }),
            }),
          }),
        }),
        insert: insertSpy,
      }),
    };
    const rDup = await sendContact({ status: 'idle', message: '' }, valid);
    expect(rDup.status).toBe('error');
    expect(rDup.message).toMatch(/already sent/i);
    expect(insertSpy).not.toHaveBeenCalled();

    // Valid unique submission inserts status='new' and submission_hash.
    const updateEqSpy = vi.fn().mockResolvedValue({ error: null });
    mockAdminClientRef.current = {
      rpc: vi.fn().mockResolvedValue({ data: [{ allowed: true, remaining: 2 }], error: null }),
      from: vi.fn().mockReturnValue({
        select: () => ({
          eq: () => ({
            gte: () => ({
              limit: vi.fn().mockResolvedValue({ data: [], error: null }),
            }),
          }),
        }),
        insert: vi.fn().mockReturnValue({
          select: () => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'msg-123', created_at: '2026-12-19T12:00:00.000Z' },
              error: null,
            }),
          }),
        }),
        update: vi.fn().mockReturnValue({ eq: updateEqSpy }),
      }),
    };
    const rOk = await sendContact({ status: 'idle', message: '' }, valid);
    expect(rOk.status).toBe('success');
    expect(mockSendNotifications).toHaveBeenCalledWith(
      expect.objectContaining({ messageId: 'msg-123', email: 'ada@analytical.org' }),
    );
    expect(hashContactSubmission('ada@analytical.org', 'Project Inquiry', 'msg')).toHaveLength(64);
  });

  it('never leaks internal DB error messages on insert failure', async () => {
    mockSendNotifications.mockClear();
    mockAdminClientRef.current = {
      rpc: vi.fn().mockResolvedValue({ data: [{ allowed: true, remaining: 2 }], error: null }),
      from: vi.fn().mockReturnValue({
        select: () => ({
          eq: () => ({
            gte: () => ({
              limit: vi.fn().mockResolvedValue({ data: [], error: null }),
            }),
          }),
        }),
        insert: vi.fn().mockReturnValue({
          select: () => ({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'secret_pg_internal_detail' },
            }),
          }),
        }),
      }),
    };
    const res = await sendContact(
      { status: 'idle', message: '' },
      makeForm({
        name: 'Ada',
        email: 'ada@analytical.org',
        subject: 'Hi',
        message: 'Testing error sanitization on insert failure.',
      }),
    );
    expect(res.status).toBe('error');
    expect(res.message).not.toContain('secret_pg_internal_detail');
    expect(mockSendNotifications).not.toHaveBeenCalled();
  });
});

describe('Admin authorization, magic link, mutations & auth callback', () => {
  beforeEach(() => {
    mockRedirect.mockClear();
    mockRevalidatePath.mockClear();
    mockHeaders.clear();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://proj.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-test-key');
    vi.stubEnv('ADMIN_EMAIL', 'admin@portfolio.dev');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('ignores spoofed Origin header and refuses magic link when site URL is invalid', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    mockHeaders.set('origin', 'https://evil-attacker.invalid');
    const otpSpy = vi.fn();
    mockAuthClientRef.current = { auth: { signInWithOtp: otpSpy } };
    mockAdminClientRef.current = { rpc: vi.fn() };

    await expect(sendMagicLink(makeForm({ email: 'admin@portfolio.dev' }))).rejects.toThrow(
      'NEXT_REDIRECT:/admin?sent=1',
    );
    expect(otpSpy).not.toHaveBeenCalled();
  });

  it('throttles magic-link requests via shared rate limiter', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://portfolio.dev');
    const otpSpy = vi.fn().mockResolvedValue({ error: null });
    mockAuthClientRef.current = { auth: { signInWithOtp: otpSpy } };
    mockAdminClientRef.current = {
      rpc: vi.fn().mockResolvedValue({ data: [{ allowed: false, remaining: 0 }], error: null }),
    };

    await expect(sendMagicLink(makeForm({ email: 'admin@portfolio.dev' }))).rejects.toThrow(
      'NEXT_REDIRECT:/admin?sent=1',
    );
    expect(otpSpy).not.toHaveBeenCalled();
  });

  it('requires non-anonymous verified email AND app_metadata.role=admin (unified policy)', async () => {
    // Email match alone without app_metadata.role='admin' must be rejected.
    mockAuthClientRef.current = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { email: 'admin@portfolio.dev', email_confirmed_at: '2026-01-01', app_metadata: {} },
          },
          error: null,
        }),
      },
    };
    expect(await getAdminUser()).toBeNull();

    // Unverified email even with admin role must be rejected.
    mockAuthClientRef.current = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { email: 'admin@portfolio.dev', email_confirmed_at: null, app_metadata: { role: 'admin' } },
          },
          error: null,
        }),
      },
    };
    expect(await getAdminUser()).toBeNull();

    // Anonymous session even with role claim must be rejected.
    mockAuthClientRef.current = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              email: 'admin@portfolio.dev',
              is_anonymous: true,
              email_confirmed_at: '2026-01-01',
              app_metadata: { role: 'admin' },
            },
          },
          error: null,
        }),
      },
    };
    expect(await getAdminUser()).toBeNull();

    // Verified non-anonymous user with server-managed admin role succeeds.
    mockAuthClientRef.current = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { email: 'other@portfolio.dev', email_confirmed_at: '2026-01-01', app_metadata: { role: 'admin' } },
          },
          error: null,
        }),
      },
    };
    expect(await getAdminUser()).not.toBeNull();
  });

  it('rejects unsafe URLs in admin mutations and surfaces DB errors', async () => {
    mockAuthClientRef.current = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { email: 'admin@portfolio.dev', email_confirmed_at: '2026-01-01', app_metadata: { role: 'admin' } },
          },
          error: null,
        }),
      },
    };
    mockAdminClientRef.current = {
      from: vi.fn().mockReturnValue({
        insert: vi.fn().mockResolvedValue({ error: { message: 'insert failed' } }),
        upsert: vi.fn().mockResolvedValue({ error: { message: 'upsert failed' } }),
      }),
    };

    await expect(
      addTestimonial(makeForm({ author: 'Bob', quote: 'Great work', avatar_url: 'javascript:alert(1)' })),
    ).rejects.toThrow('NEXT_REDIRECT:/admin?error=invalid_url');

    await expect(
      upsertProject(makeForm({ slug: 'forgesim', github_url: 'https://github.com/a/b', live_url: 'data:text/html,x' })),
    ).rejects.toThrow('NEXT_REDIRECT:/admin?error=invalid_url');

    await expect(
      addTestimonial(makeForm({ author: 'Bob', quote: 'Great work', avatar_url: 'https://example.org/a.png' })),
    ).rejects.toThrow('NEXT_REDIRECT:/admin?error=db_error');
  });

  it('redirects auth callback failures to /admin?authError=1', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://portfolio.dev');
    mockAuthClientRef.current = {
      auth: { exchangeCodeForSession: vi.fn().mockResolvedValue({ error: { message: 'bad code' } }) },
    };

    const resMissing = await authCallbackGet(new Request('https://portfolio.dev/auth/callback'));
    expect(resMissing.headers.get('location')).toBe('https://portfolio.dev/admin?authError=1');

    const resBad = await authCallbackGet(new Request('https://portfolio.dev/auth/callback?code=bad'));
    expect(resBad.headers.get('location')).toBe('https://portfolio.dev/admin?authError=1');
  });
});

describe('Supabase migration SQL definitions', () => {
  const migDir = path.resolve(process.cwd(), 'supabase/migrations');

  it('defines non-destructive baseline and hardening migrations with expected security rules', () => {
    const files = fs.readdirSync(migDir).sort();
    expect(files).toEqual([
      '20261219000100_baseline.sql',
      '20261219000200_security_and_reliability.sql',
      '20261219000300_contact_notifications.sql',
      '20261219000400_align_admin_policy.sql',
    ]);

    const hardening = fs.readFileSync(path.join(migDir, files[1]), 'utf8');
    expect(hardening).not.toMatch(/drop\s+table/i);
    expect(hardening).toContain('drop policy if exists "public can insert messages" on public.contact_messages;');
    expect(hardening).toContain("check (status in ('new', 'read', 'replied', 'archived'))");
    expect(hardening).toContain('public.consume_rate_limit');
    expect(hardening).toContain('public.is_portfolio_admin()');
    expect(hardening).toContain('5242880');
    expect(hardening).toContain('testimonials_approved_created_idx');
  });
});

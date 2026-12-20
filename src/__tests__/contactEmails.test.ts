import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  buildOwnerNotificationEmail,
  buildVisitorAckEmail,
  escapeHtml,
  getEmailConfig,
  isTransientEmailError,
  sendContactNotifications,
  sendEmailWithRetry,
  stripHeaderNewlines,
} from '@/lib/email/contactEmails';

const TEST_CONFIG = {
  apiKey: 're_test_mock_key',
  from: 'Portfolio <contact@verified-domain.example>',
  ownerEmail: 'owner@verified-domain.example',
};

const BASE_PAYLOAD = {
  messageId: 'uuid-test-001',
  name: 'Grace <script>alert(1)</script>',
  email: 'grace@visitor.org',
  subject: 'Collaboration\r\nBcc:evil@bad.org',
  message: 'Line 1 with <b>HTML</b> & "quotes"\nLine 2',
  submittedAt: '2026-12-19T12:00:00.000Z',
};

describe('Contact Email Escaping & Templates', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('escapes HTML special characters and strips CR/LF from headers', () => {
    expect(escapeHtml(`<script>"a"&'b'</script>`)).toBe(
      '&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/script&gt;',
    );
    expect(stripHeaderNewlines('Hello\r\nBcc: bad@host')).toBe('Hello Bcc: bad@host');
  });

  it('builds owner email with escaped content, timestamp, and admin link', () => {
    const mail = buildOwnerNotificationEmail(BASE_PAYLOAD, 'https://portfolio.dev/admin');
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(mail.html).toContain('grace@visitor.org');
    expect(mail.html).toContain('Line 1 with &lt;b&gt;HTML&lt;/b&gt;');
    expect(mail.html).toContain('https://portfolio.dev/admin');
    expect(mail.html).toContain('Open Admin Dashboard');
    expect(mail.html).toContain('2026-12-19T12:00:00.000Z');
    expect(mail.text).toContain('https://portfolio.dev/admin');
    expect(mail.text).toContain('Line 1 with <b>HTML</b>');
  });

  it('builds independent visitor acknowledgement without admin details, message, IDs, or statuses', () => {
    const mail = buildVisitorAckEmail(BASE_PAYLOAD, 'https://gaurav-mane-portfolio.vercel.app/');
    expect(mail.subject).toBe('Thanks for reaching out! — Gaurav Mane');

    // Escaped visitor greeting, thank-you copy, signature, and portfolio link
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('Hi Grace &lt;script&gt;alert(1)&lt;/script&gt;,');
    expect(mail.html).toContain('Thank you for getting in touch!');
    expect(mail.html).toContain('Explore Portfolio');
    expect(mail.html).toContain('https://gaurav-mane-portfolio.vercel.app/');
    expect(mail.html).toContain('Walchand College of Engineering, Sangli');
    expect(mail.text).toContain('Hi Grace <script>alert(1)</script>,');
    expect(mail.text).toContain('Thank you for getting in touch!');
    expect(mail.text).toContain("I've successfully received your message through my portfolio.");
    expect(mail.text).toContain('Portfolio: https://gaurav-mane-portfolio.vercel.app/');

    // Must never contain admin links/buttons, submitted message, email, timestamp, IDs, or statuses
    for (const content of [mail.subject, mail.html, mail.text]) {
      expect(content).not.toContain('/admin');
      expect(content).not.toContain('Open Admin Dashboard');
      expect(content).not.toContain(BASE_PAYLOAD.message);
      expect(content).not.toContain('Line 1 with');
      expect(content).not.toContain(BASE_PAYLOAD.email);
      expect(content).not.toContain(BASE_PAYLOAD.subject);
      expect(content).not.toContain(BASE_PAYLOAD.messageId);
      expect(content).not.toContain(BASE_PAYLOAD.submittedAt);
      expect(content).not.toContain('email_delivery_status');
      expect(content).not.toContain('owner@verified-domain.example');
      expect(content).not.toContain('partial');
      expect(content).not.toContain('supabase');
    }
    expect(mail.text.toLowerCase()).not.toMatch(/24 hours|48 hours|within \d+/);
  });

  it('sends completely independent owner and visitor templates in sendContactNotifications', async () => {
    const sent = new Map<string, { to: string; subject: string; html: string; text: string }>();
    const res = await sendContactNotifications(BASE_PAYLOAD, {
      config: TEST_CONFIG,
      adminUrl: 'https://gaurav-mane-portfolio.vercel.app/admin',
      portfolioUrl: 'https://gaurav-mane-portfolio.vercel.app/',
      retryOptions: { maxAttempts: 1 },
      sendFn: async (email, key) => {
        sent.set(key, { to: email.to, subject: email.subject, html: email.html, text: email.text });
        return { error: null };
      },
    });

    expect(res.status).toBe('sent');
    const owner = sent.get('contact-uuid-test-001-owner')!;
    const visitor = sent.get('contact-uuid-test-001-visitor')!;
    expect(owner.to).toBe(TEST_CONFIG.ownerEmail);
    expect(owner.html).toContain('Open Admin Dashboard');
    expect(owner.html).toContain('/admin');

    expect(visitor.to).toBe(BASE_PAYLOAD.email);
    expect(visitor.subject).toBe('Thanks for reaching out! — Gaurav Mane');
    expect(visitor.html).not.toContain('/admin');
    expect(visitor.html).not.toContain('Open Admin Dashboard');
    expect(visitor.text).not.toContain('/admin');
    expect(visitor.text).not.toContain('Line 1 with');
    expect(visitor.text).not.toContain(BASE_PAYLOAD.messageId);
  });

  it('returns null config gracefully when env vars are missing or malformed', () => {
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('CONTACT_FROM_EMAIL', '');
    vi.stubEnv('CONTACT_NOTIFICATION_EMAIL', '');
    expect(getEmailConfig()).toBeNull();

    vi.stubEnv('RESEND_API_KEY', 're_mock');
    vi.stubEnv('CONTACT_FROM_EMAIL', 'not-an-email');
    vi.stubEnv('CONTACT_NOTIFICATION_EMAIL', 'owner@domain.org');
    expect(getEmailConfig()).toBeNull();
  });
});

describe('Email Retry, Idempotency & Independent Delivery', () => {
  it('classifies transient vs permanent email errors accurately', () => {
    expect(isTransientEmailError({ statusCode: 429, message: 'Rate limited' })).toBe(true);
    expect(isTransientEmailError({ statusCode: 503, message: 'Service unavailable' })).toBe(true);
    expect(isTransientEmailError({ name: 'TimeoutError', message: 'timed out' })).toBe(true);
    expect(isTransientEmailError({ statusCode: 422, message: 'Domain not verified' })).toBe(false);
    expect(isTransientEmailError({ statusCode: 401, message: 'Invalid API key' })).toBe(false);
  });

  it('retries transient errors and does not retry permanent errors', async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    let calls = 0;
    const okAfterRetry = await sendEmailWithRetry(
      async () => {
        calls++;
        return calls === 1 ? { error: { statusCode: 429, message: 'rate limit' } } : { error: null };
      },
      { maxAttempts: 2, baseDelayMs: 10, sleep },
    );
    expect(okAfterRetry.ok).toBe(true);
    expect(okAfterRetry.attempts).toBe(2);
    expect(sleep).toHaveBeenCalledTimes(1);

    let permCalls = 0;
    const permFail = await sendEmailWithRetry(
      async () => {
        permCalls++;
        return { error: { statusCode: 422, message: 'Unverified sender' } };
      },
      { maxAttempts: 2, baseDelayMs: 10, sleep },
    );
    expect(permFail.ok).toBe(false);
    expect(permCalls).toBe(1);
  });

  it('skips cleanly when email config is missing', async () => {
    const sendFn = vi.fn();
    const res = await sendContactNotifications(BASE_PAYLOAD, { config: null, sendFn });
    expect(res).toEqual({
      status: 'skipped',
      ownerSent: false,
      visitorSent: false,
      ownerNotifiedAt: null,
      visitorAckAt: null,
    });
    expect(sendFn).not.toHaveBeenCalled();
  });

  it('uses deterministic idempotency keys, sets replyTo, and never uses visitor email as sender', async () => {
    const seen: Array<{ from: string; to: string; replyTo?: string; key: string }> = [];
    const res = await sendContactNotifications(BASE_PAYLOAD, {
      config: TEST_CONFIG,
      adminUrl: 'https://portfolio.dev/admin',
      retryOptions: { maxAttempts: 2, baseDelayMs: 5, sleep: async () => {} },
      sendFn: async (email, idempotencyKey) => {
        seen.push({ from: email.from, to: email.to, replyTo: email.replyTo, key: idempotencyKey });
        return { error: null };
      },
    });

    expect(res.status).toBe('sent');
    expect(res.ownerSent).toBe(true);
    expect(res.visitorSent).toBe(true);
    expect(seen).toHaveLength(2);
    for (const s of seen) {
      expect(s.from).toBe(TEST_CONFIG.from);
      expect(s.from).not.toContain(BASE_PAYLOAD.email);
    }
    expect(seen.find((s) => s.key === 'contact-uuid-test-001-owner')?.replyTo).toBe(
      BASE_PAYLOAD.email,
    );
    expect(seen.some((s) => s.key === 'contact-uuid-test-001-visitor')).toBe(true);
  });

  it('handles owner and visitor delivery failures independently (partial status)', async () => {
    const resOwnerFail = await sendContactNotifications(BASE_PAYLOAD, {
      config: TEST_CONFIG,
      retryOptions: { maxAttempts: 1 },
      sendFn: async (_email, key) =>
        key.endsWith('-owner')
          ? { error: { statusCode: 422, message: 'blocked' } }
          : { error: null },
    });
    expect(resOwnerFail.status).toBe('partial');
    expect(resOwnerFail.ownerSent).toBe(false);
    expect(resOwnerFail.visitorSent).toBe(true);

    const resVisitorFail = await sendContactNotifications(BASE_PAYLOAD, {
      config: TEST_CONFIG,
      retryOptions: { maxAttempts: 1 },
      sendFn: async (_email, key) =>
        key.endsWith('-visitor')
          ? { error: { statusCode: 500, message: 'server error' } }
          : { error: null },
    });
    expect(resVisitorFail.status).toBe('partial');
    expect(resVisitorFail.ownerSent).toBe(true);
    expect(resVisitorFail.visitorSent).toBe(false);
  });
});

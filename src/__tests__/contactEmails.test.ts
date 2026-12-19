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
    expect(mail.html).toContain('https://portfolio.dev/admin');
    expect(mail.html).toContain('2026-12-19T12:00:00.000Z');
  });

  it('builds visitor acknowledgement without admin info or promised response window', () => {
    const mail = buildVisitorAckEmail(BASE_PAYLOAD);
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).not.toContain('/admin');
    expect(mail.html).not.toContain('owner@verified-domain.example');
    expect(mail.text.toLowerCase()).not.toMatch(/24 hours|48 hours|within \d+/);
    expect(mail.text).toContain('received');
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

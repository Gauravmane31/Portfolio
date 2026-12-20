import 'server-only';
import { Resend } from 'resend';
import { getConfiguredSiteUrl } from '@/lib/seo';

export interface EmailConfig {
  apiKey: string;
  from: string;
  ownerEmail: string;
}

export interface ContactEmailPayload {
  messageId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  submittedAt: string;
}

export type EmailDeliveryStatus = 'sent' | 'partial' | 'failed' | 'skipped';

export interface NotificationResult {
  status: EmailDeliveryStatus;
  ownerSent: boolean;
  visitorSent: boolean;
  ownerNotifiedAt: string | null;
  visitorAckAt: string | null;
}

const SIMPLE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DISPLAY_EMAIL_PATTERN = /<([^\s@]+@[^\s@]+\.[^\s@]{2,})>$/;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Strips CR/LF characters to prevent email header injection in subject lines. */
export function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function isValidFromAddress(value: string): boolean {
  if (!value) return false;
  if (SIMPLE_EMAIL_PATTERN.test(value)) return true;
  const match = value.trim().match(DISPLAY_EMAIL_PATTERN);
  return Boolean(match && SIMPLE_EMAIL_PATTERN.test(match[1]));
}

/** Reads server-only Resend configuration without inventing sender addresses or credentials. */
export function getEmailConfig(): EmailConfig | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim();
  const ownerEmail = process.env.CONTACT_NOTIFICATION_EMAIL?.trim();

  if (!apiKey || !from || !ownerEmail) return null;
  if (!isValidFromAddress(from)) return null;
  if (!SIMPLE_EMAIL_PATTERN.test(ownerEmail)) return null;

  return { apiKey, from, ownerEmail };
}

function formatSubmittedTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toUTCString()} (${iso})`;
}

export function buildOwnerNotificationEmail(
  payload: ContactEmailPayload,
  adminUrl: string | null,
): { subject: string; html: string; text: string } {
  const safeName = escapeHtml(payload.name);
  const safeEmail = escapeHtml(payload.email);
  const safeSubject = escapeHtml(payload.subject);
  const safeMessageHtml = escapeHtml(payload.message).replace(/\r?\n/g, '<br />');
  const formattedTime = formatSubmittedTimestamp(payload.submittedAt);
  const safeTime = escapeHtml(formattedTime);
  const safeAdminUrl = adminUrl ? escapeHtml(adminUrl) : null;

  const subjectLine = stripHeaderNewlines(`[Portfolio] New enquiry: ${payload.subject}`).slice(0, 180);

  const adminButtonHtml = safeAdminUrl
    ? `<p style="margin:24px 0 0;"><a href="${safeAdminUrl}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#54DFF2;color:#04111D;font-weight:600;text-decoration:none;font-size:14px;">Open Admin Dashboard</a></p>`
    : '';

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#04111D;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#F1F5F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#04111D;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#071C2B;border:1px solid rgba(84,223,242,0.22);border-radius:16px;padding:28px;">
            <tr>
              <td>
                <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#54DFF2;font-family:monospace;">New Portfolio Enquiry</p>
                <h1 style="margin:0 0 20px;font-size:20px;line-height:1.3;color:#F1F5F9;">${safeSubject}</h1>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(255,255,255,0.08);border-bottom:1px solid rgba(255,255,255,0.08);padding:14px 0;margin-bottom:20px;font-size:14px;color:#CBD5E1;">
                  <tr>
                    <td style="padding:4px 0;width:110px;color:#9AAAC0;">Name</td>
                    <td style="padding:4px 0;color:#F1F5F9;">${safeName}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;color:#9AAAC0;">Email</td>
                    <td style="padding:4px 0;"><a href="mailto:${safeEmail}" style="color:#54DFF2;text-decoration:none;">${safeEmail}</a></td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;color:#9AAAC0;">Submitted</td>
                    <td style="padding:4px 0;color:#CBD5E1;">${safeTime}</td>
                  </tr>
                </table>

                <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#9AAAC0;">Message</p>
                <div style="padding:16px;border-radius:12px;background:#04111D;border:1px solid rgba(255,255,255,0.08);font-size:14px;line-height:1.6;color:#E2E8F0;">${safeMessageHtml}</div>

                ${adminButtonHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textLines = [
    `New portfolio enquiry`,
    `Subject: ${payload.subject}`,
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Submitted: ${formattedTime}`,
    '',
    payload.message,
    ...(adminUrl ? ['', `Admin Dashboard: ${adminUrl}`] : []),
  ];

  return { subject: subjectLine, html, text: textLines.join('\n') };
}

const DEFAULT_PORTFOLIO_URL = 'https://gaurav-mane-portfolio.vercel.app/';

function normalizePortfolioUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_PORTFOLIO_URL;
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

/**
 * Independent visitor acknowledgement template.
 * Intentionally typed to accept only the visitor's name so message content,
 * email address, internal IDs, timestamps, and admin links can never leak in.
 */
export function buildVisitorAckEmail(
  payload: Pick<ContactEmailPayload, 'name'>,
  portfolioUrl: string = DEFAULT_PORTFOLIO_URL,
): { subject: string; html: string; text: string } {
  const safeName = escapeHtml(payload.name);
  const resolvedUrl = normalizePortfolioUrl(portfolioUrl);
  const safePortfolioUrl = escapeHtml(resolvedUrl);

  const subjectLine = 'Thanks for reaching out! — Gaurav Mane';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(subjectLine)}</title>
  </head>
  <body style="margin:0;padding:0;background:#04111D;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F1F5F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#04111D;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#071C2B;border:1px solid rgba(84,223,242,0.22);border-radius:16px;">
            <tr>
              <td style="padding:32px 28px;">
                <p style="margin:0 0 10px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#54DFF2;font-family:'Courier New',Courier,monospace;">Message Received</p>
                <h1 style="margin:0 0 20px;font-size:22px;line-height:1.35;font-weight:600;color:#F1F5F9;">Hi ${safeName},</h1>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#E2E8F0;">
                  Thank you for getting in touch!
                </p>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#CBD5E1;">
                  I&#39;ve successfully received your message through my portfolio. I appreciate you taking the time to reach out.
                </p>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#CBD5E1;">
                  I&#39;ll review your enquiry and get back to you as soon as possible.
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#CBD5E1;">
                  In the meantime, feel free to explore my portfolio and projects.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
                  <tr>
                    <td style="border-radius:10px;background:#54DFF2;">
                      <a href="${safePortfolioUrl}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#04111D;text-decoration:none;border-radius:10px;">Explore Portfolio</a>
                    </td>
                  </tr>
                </table>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid rgba(255,255,255,0.1);padding-top:20px;">
                  <tr>
                    <td>
                      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#CBD5E1;">Best regards,</p>
                      <p style="margin:0;font-size:14px;line-height:1.6;color:#F1F5F9;">
                        <strong>Gaurav Mane</strong><br />
                        <span style="color:#9AAAC0;">Computer Science &amp; Engineering Student</span><br />
                        <span style="color:#9AAAC0;">Walchand College of Engineering, Sangli</span>
                      </p>
                      <p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:#9AAAC0;">
                        Portfolio: <a href="${safePortfolioUrl}" style="color:#54DFF2;text-decoration:none;">${safePortfolioUrl}</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Hi ${payload.name},`,
    '',
    'Thank you for getting in touch!',
    '',
    "I've successfully received your message through my portfolio. I appreciate you taking the time to reach out.",
    '',
    "I'll review your enquiry and get back to you as soon as possible.",
    '',
    'In the meantime, feel free to explore my portfolio and projects.',
    '',
    'Best regards,',
    '',
    'Gaurav Mane',
    'Computer Science & Engineering Student',
    'Walchand College of Engineering, Sangli',
    '',
    `Portfolio: ${resolvedUrl}`,
  ].join('\n');

  return { subject: subjectLine, html, text };
}

export interface EmailSendError {
  statusCode?: number;
  name?: string;
  message: string;
}

export function isTransientEmailError(error: EmailSendError | null | undefined): boolean {
  if (!error) return false;
  if (typeof error.statusCode === 'number') {
    if (error.statusCode === 429) return true;
    if (error.statusCode >= 500) return true;
    if (error.statusCode >= 400 && error.statusCode < 500) return false;
  }
  const text = `${error.name ?? ''} ${error.message ?? ''}`.toLowerCase();
  return /rate.?limit|timeout|timed out|abort|econnreset|enotfound|fetch failed|network|temporar/.test(
    text,
  );
}

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  timeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function sendEmailWithRetry(
  sender: () => Promise<{ error: EmailSendError | null }>,
  options: RetryOptions = {},
): Promise<{ ok: boolean; attempts: number; lastError: EmailSendError | null }> {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 2);
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 250);
  const timeoutMs = Math.max(50, options.timeoutMs ?? 8000);
  const sleep = options.sleep ?? defaultSleep;

  let lastError: EmailSendError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const outcome = await Promise.race([
        sender(),
        new Promise<{ error: EmailSendError }>((resolve) => {
          timer = setTimeout(
            () => resolve({ error: { name: 'TimeoutError', message: 'Email request timed out' } }),
            timeoutMs,
          );
        }),
      ]);

      if (!outcome.error) {
        return { ok: true, attempts: attempt, lastError: null };
      }
      lastError = outcome.error;
    } catch (err) {
      lastError = {
        name: err instanceof Error ? err.name : 'Error',
        message: err instanceof Error ? err.message : 'Unexpected email delivery error',
      };
    } finally {
      if (timer) clearTimeout(timer);
    }

    if (attempt < maxAttempts && isTransientEmailError(lastError)) {
      await sleep(baseDelayMs * Math.pow(2, attempt - 1));
      continue;
    }
    break;
  }

  return { ok: false, attempts: maxAttempts, lastError };
}

export interface SendNotificationsDeps {
  config?: EmailConfig | null;
  sendFn?: (
    email: {
      from: string;
      to: string;
      replyTo?: string;
      subject: string;
      html: string;
      text: string;
    },
    idempotencyKey: string,
  ) => Promise<{ error: EmailSendError | null }>;
  retryOptions?: RetryOptions;
  adminUrl?: string | null;
  portfolioUrl?: string;
}

/**
 * Dispatches owner notification and visitor acknowledgement independently with
 * deterministic per-submission idempotency keys and bounded retries.
 * Never throws, never exposes credentials, and never logs message bodies.
 */
export async function sendContactNotifications(
  payload: ContactEmailPayload,
  deps: SendNotificationsDeps = {},
): Promise<NotificationResult> {
  const config = deps.config !== undefined ? deps.config : getEmailConfig();
  if (!config) {
    console.info('[email] Resend configuration missing; skipping notifications for saved submission.');
    return {
      status: 'skipped',
      ownerSent: false,
      visitorSent: false,
      ownerNotifiedAt: null,
      visitorAckAt: null,
    };
  }

  const sendFn =
    deps.sendFn ??
    (async (email, idempotencyKey) => {
      const resend = new Resend(config.apiKey);
      const { error } = await resend.emails.send(email, { idempotencyKey });
      return {
        error: error
          ? {
              statusCode: (error as { statusCode?: number }).statusCode,
              name: error.name,
              message: error.message,
            }
          : null,
      };
    });

  const siteUrl = getConfiguredSiteUrl();
  const adminUrl = deps.adminUrl !== undefined ? deps.adminUrl : siteUrl ? `${siteUrl}/admin` : null;
  const portfolioUrl = deps.portfolioUrl ?? (siteUrl ? `${siteUrl}/` : DEFAULT_PORTFOLIO_URL);

  const ownerTemplate = buildOwnerNotificationEmail(payload, adminUrl);
  const visitorTemplate = buildVisitorAckEmail(payload, portfolioUrl);

  const [ownerResult, visitorResult] = await Promise.all([
    sendEmailWithRetry(
      () =>
        sendFn(
          {
            from: config.from,
            to: config.ownerEmail,
            replyTo: payload.email,
            subject: ownerTemplate.subject,
            html: ownerTemplate.html,
            text: ownerTemplate.text,
          },
          `contact-${payload.messageId}-owner`,
        ),
      deps.retryOptions,
    ),
    sendEmailWithRetry(
      () =>
        sendFn(
          {
            from: config.from,
            to: payload.email,
            subject: visitorTemplate.subject,
            html: visitorTemplate.html,
            text: visitorTemplate.text,
          },
          `contact-${payload.messageId}-visitor`,
        ),
      deps.retryOptions,
    ),
  ]);

  const nowIso = new Date().toISOString();

  if (!ownerResult.ok) {
    console.error(
      `[email] Owner notification failed for id=${payload.messageId} code=${ownerResult.lastError?.statusCode ?? 'unknown'} reason=${ownerResult.lastError?.name ?? 'error'}`,
    );
  }
  if (!visitorResult.ok) {
    console.error(
      `[email] Visitor acknowledgement failed for id=${payload.messageId} code=${visitorResult.lastError?.statusCode ?? 'unknown'} reason=${visitorResult.lastError?.name ?? 'error'}`,
    );
  }

  let status: EmailDeliveryStatus = 'failed';
  if (ownerResult.ok && visitorResult.ok) status = 'sent';
  else if (ownerResult.ok || visitorResult.ok) status = 'partial';

  return {
    status,
    ownerSent: ownerResult.ok,
    visitorSent: visitorResult.ok,
    ownerNotifiedAt: ownerResult.ok ? nowIso : null,
    visitorAckAt: visitorResult.ok ? nowIso : null,
  };
}

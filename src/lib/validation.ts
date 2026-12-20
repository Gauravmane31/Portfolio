export type ContactInput = { name: string; email: string; subject: string; message: string };
export type FieldErrors = Partial<Record<keyof ContactInput, string>>;
export type ContactState = { status: 'idle' | 'success' | 'error'; message: string; errors?: FieldErrors };

export const CONTACT_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Strips control characters and angle brackets, trims and caps length. */
export function sanitize(value: unknown, max: number, multiline = false): string {
  const control = multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g;
  return String(value ?? '').replace(control, ' ').replace(/[<>]/g, '').trim().slice(0, max);
}

export function isValidContactStatus(value: unknown): value is ContactStatus {
  return typeof value === 'string' && (CONTACT_STATUSES as readonly string[]).includes(value);
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

export function isValidSlug(value: string): boolean {
  return value.length >= 1 && value.length <= 80 && SLUG.test(value);
}

export interface SafeUrlOptions {
  allowRelative?: boolean;
  maxLength?: number;
}

/**
 * Strictly validates external URLs (http/https only) and optional single-slash
 * relative paths. Rejects javascript:, data:, file:, vbscript:, protocol-relative
 * URLs (//host), control characters, and malformed URLs.
 */
export function validateSafeUrl(raw: unknown, options: SafeUrlOptions = {}): string | null {
  const maxLength = options.maxLength ?? 500;
  const cleaned = sanitize(raw, maxLength);
  if (!cleaned) return null;

  if (options.allowRelative && cleaned.startsWith('/')) {
    // Disallow protocol-relative paths like "//evil.example" or backslashes.
    if (cleaned.startsWith('//') || cleaned.includes('\\')) return null;
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function validateContact(raw: Record<string, unknown>): {
  ok: boolean;
  data: ContactInput;
  errors: FieldErrors;
} {
  const data: ContactInput = {
    name: sanitize(raw.name, 100),
    email: sanitize(raw.email, 200).toLowerCase(),
    subject: sanitize(raw.subject, 150),
    message: sanitize(raw.message, 3000, true),
  };
  const errors: FieldErrors = {};
  if (!data.name) errors.name = 'Please enter your name.';
  if (!data.email) errors.email = 'Please enter your email.';
  else if (!EMAIL.test(data.email)) errors.email = 'Please enter a valid email address.';
  if (!data.subject) errors.subject = 'Please enter a subject.';
  if (!data.message) errors.message = 'Please enter a message.';
  else if (data.message.length < 10) errors.message = 'Message should be at least 10 characters.';
  return { ok: Object.keys(errors).length === 0, data, errors };
}

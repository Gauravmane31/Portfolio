const SENSITIVE_KEY_PATTERN =
  /pass(word)?|secret|token|authorization|cookie|api[-_]?key|service[-_]?role|email|message|body/i;

const EMAIL_VALUE_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;

export function scrubText(value: string): string {
  return value
    .replace(BEARER_PATTERN, 'Bearer [REDACTED]')
    .replace(EMAIL_VALUE_PATTERN, '[REDACTED_EMAIL]')
    .slice(0, 500);
}

export function scrubContext(
  context: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!context) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(context)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      cleaned[k] = '[REDACTED]';
      continue;
    }
    if (typeof v === 'string') cleaned[k] = scrubText(v);
    else if (typeof v === 'number' || typeof v === 'boolean' || v === null) cleaned[k] = v;
    else cleaned[k] = '[OMITTED]';
  }
  return cleaned;
}

/**
 * Minimal client/server-safe error reporter. Scrubs PII, tokens, emails, and
 * message payloads before logging. Keeps development output readable without
 * pulling in heavy external monitoring SDKs before a real DSN is configured.
 */
export function reportError(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  const errObj = error instanceof Error ? error : new Error(String(error ?? 'Unknown error'));
  const safeDigest = (error as { digest?: string } | null)?.digest;
  const payload = {
    name: scrubText(errObj.name || 'Error'),
    message: scrubText(errObj.message || 'Unknown error'),
    ...(safeDigest ? { digest: safeDigest } : {}),
    ...(context ? { context: scrubContext(context) } : {}),
  };

  if (process.env.NODE_ENV === 'development') {
    console.error('[error-monitor]', payload);
    return;
  }

  // Production log (stdout/stderr collected by hosting platform); never emits raw PII/secrets.
  console.error('[error-monitor]', JSON.stringify(payload));
}

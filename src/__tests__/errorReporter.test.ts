import { describe, expect, it } from 'vitest';
import { scrubContext, scrubText } from '@/lib/monitoring/errorReporter';

describe('Error Reporter PII & Secret Scrubbing', () => {
  it('redacts emails and bearer tokens from error messages', () => {
    const raw = 'Auth failed for alice@example.org using Bearer abc123.def456-ghi';
    const scrubbed = scrubText(raw);
    expect(scrubbed).not.toContain('alice@example.org');
    expect(scrubbed).not.toContain('abc123.def456-ghi');
    expect(scrubbed).toContain('[REDACTED_EMAIL]');
    expect(scrubbed).toContain('Bearer [REDACTED]');
  });

  it('redacts sensitive context keys while preserving safe metadata', () => {
    const ctx = scrubContext({
      boundary: 'app/error.tsx',
      apiKey: 're_secret_123',
      password: 'hunter2',
      authorization: 'Bearer xyz',
      message: 'private user contact message',
      statusCode: 500,
    });
    expect(ctx).toEqual({
      boundary: 'app/error.tsx',
      apiKey: '[REDACTED]',
      password: '[REDACTED]',
      authorization: '[REDACTED]',
      message: '[REDACTED]',
      statusCode: 500,
    });
  });
});

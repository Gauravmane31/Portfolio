import { describe, expect, it } from 'vitest';
import { sanitize, validateContact } from '@/lib/validation';

describe('validateContact', () => {
  it('accepts a valid submission', () => {
    const r = validateContact({ name: 'Ada', email: 'ADA@example.com', subject: 'Hi', message: 'Hello there, nice site!' });
    expect(r.ok).toBe(true);
    expect(r.data.email).toBe('ada@example.com');
  });
  it('rejects missing and malformed fields', () => {
    const r = validateContact({ name: '', email: 'nope', subject: '', message: 'short' });
    expect(r.ok).toBe(false);
    expect(Object.keys(r.errors).sort()).toEqual(['email', 'message', 'name', 'subject']);
  });
  it('strips angle brackets and control chars', () => {
    expect(sanitize('<b>hi</b>\u0000', 50)).toBe('bhi/b');
  });
});

import 'server-only';
import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getConfiguredSiteUrl } from '@/lib/seo';

const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * Resolves the canonical Supabase Auth redirect URL strictly from
 * NEXT_PUBLIC_SITE_URL. Never trusts incoming Origin/Host headers.
 * - Production: HTTPS only.
 * - Development: HTTPS or localhost/127.0.0.1 HTTP.
 */
export function getSafeAuthRedirectUrl(
  callbackPath = '/auth/callback',
  nodeEnv: string = process.env.NODE_ENV ?? 'production',
): string | null {
  const configured = getConfiguredSiteUrl();
  if (!configured) return null;

  try {
    const originUrl = new URL(configured);
    const isHttps = originUrl.protocol === 'https:';
    const isLocalHttp =
      nodeEnv !== 'production' &&
      originUrl.protocol === 'http:' &&
      LOCAL_DEV_HOSTS.has(originUrl.hostname);

    if (!isHttps && !isLocalHttp) return null;

    const normalizedPath = callbackPath.startsWith('/') && !callbackPath.startsWith('//')
      ? callbackPath
      : '/auth/callback';

    const target = new URL(normalizedPath, originUrl.origin);
    if (target.origin !== originUrl.origin) return null;
    return target.toString();
  } catch {
    return null;
  }
}

/** One-way SHA-256 hash so raw IP addresses and message bodies are never stored. */
export function hashIdentifier(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? 'portfolio-rl-v1';
  return createHash('sha256').update(`${salt}:${value}`).digest('hex');
}

/** Compute a deterministic duplicate-submission digest for normalized contact fields. */
export function hashContactSubmission(email: string, subject: string, message: string): string {
  const normalized = `${email.trim().toLowerCase()}|${subject.trim().toLowerCase()}|${message.trim().replace(/\s+/g, ' ')}`;
  return createHash('sha256').update(normalized).digest('hex');
}

/**
 * Extract a client identifier preferring single-hop proxy headers over multi-hop
 * x-forwarded-for chains, then hash it immediately before persistence.
 */
export function getHashedClientIp(headerGetter: { get: (name: string) => string | null }): string {
  const singleHop =
    headerGetter.get('x-vercel-forwarded-for') ??
    headerGetter.get('cf-connecting-ip') ??
    headerGetter.get('x-real-ip');

  const rawCandidate = singleHop?.split(',')[0]?.trim()
    || headerGetter.get('x-forwarded-for')?.split(',').map((s) => s.trim()).filter(Boolean).pop()
    || 'unknown';

  return hashIdentifier(rawCandidate.slice(0, 64));
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  error?: string;
}

/**
 * Shared atomic database-backed rate limiter via Postgres RPC `consume_rate_limit`.
 * Fails closed (allowed: false) on any database or RPC error so outages never
 * silently bypass abuse protection.
 */
export async function consumeRateLimit(
  db: SupabaseClient,
  bucket: string,
  keyHash: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  try {
    const { data, error } = await db.rpc('consume_rate_limit', {
      p_bucket: bucket,
      p_key_hash: keyHash,
      p_max_requests: maxRequests,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      console.error(`[rate-limit] RPC failed for bucket=${bucket}:`, error.message);
      return { allowed: false, remaining: 0, error: error.message };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.allowed !== 'boolean') {
      console.error(`[rate-limit] Unexpected RPC payload for bucket=${bucket}`);
      return { allowed: false, remaining: 0, error: 'invalid_rpc_response' };
    }

    return {
      allowed: row.allowed,
      remaining: typeof row.remaining === 'number' ? row.remaining : 0,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'rate_limit_exception';
    console.error(`[rate-limit] Exception for bucket=${bucket}:`, msg);
    return { allowed: false, remaining: 0, error: msg };
  }
}

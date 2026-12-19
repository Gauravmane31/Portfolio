/**
 * Resolves the configured public site URL from NEXT_PUBLIC_SITE_URL.
 * Returns null if missing, malformed, or left as a placeholder so we never
 * emit fake domains (such as example.com) in canonical tags, sitemaps, or OG URLs.
 */
export function getConfiguredSiteUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (/(^|\.)(example\.com|your-domain\.com)$/i.test(parsed.hostname)) return null;
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function toAbsoluteUrl(pathname: string, baseUrl: string | null = getConfiguredSiteUrl()): string | null {
  if (!baseUrl) return null;
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${baseUrl}${normalizedPath}`;
}

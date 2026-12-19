import 'server-only';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

/** Cookie-aware client used for admin authentication (Supabase Auth). */
export function getAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const cookieStore = cookies();
  const isProd = process.env.NODE_ENV === 'production';
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          list.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: options.sameSite ?? 'lax',
              secure: isProd ? true : Boolean(options.secure),
              path: options.path ?? '/',
            }),
          );
        } catch {
          /* called from a Server Component - safe to ignore */
        }
      },
    },
  });
}

/**
 * Unified admin authorization policy (matches SQL `public.is_portfolio_admin()`):
 * - Must be a non-anonymous authenticated user verified via `auth.getUser()`.
 * - Must have a confirmed email (`email_confirmed_at`).
 * - Must carry the server-managed claim `app_metadata.role === 'admin'`.
 *
 * No fallback to editable user_metadata or email-only authorization.
 */
export async function getAdminUser() {
  const client = getAuthClient();
  if (!client) return null;
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;

  const user = data.user;
  const isAnonymous = (user as { is_anonymous?: boolean }).is_anonymous === true;
  const isVerifiedEmail = Boolean(user.email_confirmed_at);
  const hasAdminRole = user.app_metadata?.role === 'admin';

  if (isAnonymous || !isVerifiedEmail || !hasAdminRole) {
    return null;
  }

  return user;
}

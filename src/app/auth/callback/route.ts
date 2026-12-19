import { NextResponse } from 'next/server';
import { getAuthClient } from '@/lib/supabase/server';
import { getSafeAuthRedirectUrl } from '@/lib/supabase/security';

function redirectToAdmin(query = '') {
  const canonical = getSafeAuthRedirectUrl('/admin');
  if (canonical) {
    return NextResponse.redirect(`${canonical}${query}`);
  }
  // Safe relative redirect when NEXT_PUBLIC_SITE_URL is not configured (never trusts Origin/Host).
  return new NextResponse(null, {
    status: 303,
    headers: { Location: `/admin${query}` },
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const client = getAuthClient();

  if (!code || !client) {
    return redirectToAdmin('?authError=1');
  }

  const { error } = await client.auth.exchangeCodeForSession(code);
  if (error) {
    console.error('[auth/callback] code exchange failed:', error.message);
    return redirectToAdmin('?authError=1');
  }

  return redirectToAdmin();
}

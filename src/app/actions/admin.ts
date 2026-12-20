'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getAdminUser, getAuthClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import {
  consumeRateLimit,
  getHashedClientIp,
  getSafeAuthRedirectUrl,
  hashIdentifier,
} from '@/lib/supabase/security';
import {
  type ContactStatus,
  isValidContactStatus,
  isValidSlug,
  isValidUuid,
  sanitize,
  validateSafeUrl,
} from '@/lib/validation';

export type AdminMessageActionErrorCode =
  | 'unauthorized'
  | 'config_missing'
  | 'invalid_input'
  | 'not_found'
  | 'db_error';

export type AdminMessageActionResult =
  | {
      ok: true;
      id: string;
      status?: ContactStatus;
      read_at?: string | null;
      message: string;
    }
  | {
      ok: false;
      code: AdminMessageActionErrorCode;
      message: string;
    };

const STATUS_SUCCESS_MESSAGES: Record<ContactStatus, string> = {
  new: 'Message marked as new.',
  read: 'Message marked as read.',
  replied: 'Message marked as replied.',
  archived: 'Message archived.',
};

const MAGIC_LINK_WINDOW_SECONDS = 15 * 60;
const MAGIC_LINK_MAX_PER_IP = 5;
const MAGIC_LINK_MAX_PER_EMAIL = 3;

async function requireAdmin() {
  const user = await getAdminUser();
  const db = getAdminClient();
  if (!user || !db) throw new Error('Unauthorized');
  return db;
}

export async function sendMagicLink(formData: FormData) {
  const email = sanitize(formData.get('email'), 200).toLowerCase();
  const client = getAuthClient();
  const adminDb = getAdminClient();
  const redirectTo = getSafeAuthRedirectUrl('/auth/callback');

  if (!redirectTo) {
    console.error('[auth] Refusing magic link: NEXT_PUBLIC_SITE_URL missing or invalid for current environment.');
    redirect('/admin?sent=1'); // generic response prevents account enumeration
  }

  if (client && adminDb && email) {
    // Shared atomic rate limits per hashed IP and email (fail closed on error).
    const ipHash = getHashedClientIp(headers());
    const emailHash = hashIdentifier(email);

    const ipLimit = await consumeRateLimit(
      adminDb,
      'admin_magic_link_ip',
      ipHash,
      MAGIC_LINK_MAX_PER_IP,
      MAGIC_LINK_WINDOW_SECONDS,
    );
    const emailLimit = await consumeRateLimit(
      adminDb,
      'admin_magic_link_email',
      emailHash,
      MAGIC_LINK_MAX_PER_EMAIL,
      MAGIC_LINK_WINDOW_SECONDS,
    );

    if (
      !ipLimit.error &&
      !emailLimit.error &&
      ipLimit.allowed &&
      emailLimit.allowed &&
      email === process.env.ADMIN_EMAIL?.trim().toLowerCase()
    ) {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
      });
      if (error) {
        console.error('[auth] signInWithOtp failed:', error.message);
      }
    }
  }

  redirect('/admin?sent=1'); // same response either way
}

export async function signOut() {
  const client = getAuthClient();
  if (client) {
    const { error } = await client.auth.signOut();
    if (error) console.error('[auth] signOut failed:', error.message);
  }
  redirect('/admin');
}

export async function setApproved(formData: FormData) {
  const db = await requireAdmin();
  const id = sanitize(formData.get('id'), 64);
  if (!id) redirect('/admin?error=invalid_input');

  const { error } = await db
    .from('testimonials')
    .update({ approved: formData.get('approved') === 'true' })
    .eq('id', id);

  if (error) {
    console.error('[admin] setApproved failed:', error.message);
    redirect('/admin?error=db_error');
  }
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function deleteTestimonial(formData: FormData) {
  const db = await requireAdmin();
  const id = sanitize(formData.get('id'), 64);
  if (!id) redirect('/admin?error=invalid_input');

  const { error } = await db.from('testimonials').delete().eq('id', id);
  if (error) {
    console.error('[admin] deleteTestimonial failed:', error.message);
    redirect('/admin?error=db_error');
  }
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function addTestimonial(formData: FormData) {
  const db = await requireAdmin();
  const author = sanitize(formData.get('author'), 100);
  const quote = sanitize(formData.get('quote'), 1000, true);
  if (!author || !quote) redirect('/admin?error=invalid_input');

  const rawAvatar = sanitize(formData.get('avatar_url'), 500);
  const avatarUrl = rawAvatar ? validateSafeUrl(rawAvatar, { allowRelative: true }) : null;
  if (rawAvatar && !avatarUrl) {
    redirect('/admin?error=invalid_url');
  }

  const { error } = await db.from('testimonials').insert({
    author,
    quote,
    role: sanitize(formData.get('role'), 150) || null,
    avatar_url: avatarUrl,
    approved: formData.get('approved') === 'on',
  });

  if (error) {
    console.error('[admin] addTestimonial failed:', error.message);
    redirect('/admin?error=db_error');
  }
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function upsertProject(formData: FormData) {
  const db = await requireAdmin();
  const slug = sanitize(formData.get('slug'), 80).toLowerCase();
  if (!isValidSlug(slug)) redirect('/admin?error=invalid_input');

  const rawGithub = sanitize(formData.get('github_url'), 500);
  const githubUrl = rawGithub ? validateSafeUrl(rawGithub, { allowRelative: false }) : null;
  if (rawGithub && !githubUrl) redirect('/admin?error=invalid_url');

  const rawLive = sanitize(formData.get('live_url'), 500);
  const liveUrl = rawLive ? validateSafeUrl(rawLive, { allowRelative: false }) : null;
  if (rawLive && !liveUrl) redirect('/admin?error=invalid_url');

  const rawImagePaths = sanitize(formData.get('image_paths'), 1000)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const imagePaths: string[] = [];
  for (const item of rawImagePaths) {
    const safe = validateSafeUrl(item, { allowRelative: true });
    if (!safe) redirect('/admin?error=invalid_url');
    imagePaths.push(safe);
  }

  const tech = sanitize(formData.get('tech'), 1000)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await db.from('projects').upsert(
    {
      slug,
      title: sanitize(formData.get('title'), 200) || null,
      description: sanitize(formData.get('description'), 2000, true) || null,
      tech,
      github_url: githubUrl,
      live_url: liveUrl,
      image_paths: imagePaths,
    },
    { onConflict: 'slug' },
  );

  if (error) {
    console.error('[admin] upsertProject failed:', error.message);
    redirect('/admin?error=db_error');
  }
  revalidatePath('/admin');
  revalidatePath('/');
  revalidatePath(`/projects/${slug}`);
}

async function authorizeAdminMessageAction() {
  const user = await getAdminUser();
  if (!user) {
    return {
      ok: false as const,
      result: {
        ok: false as const,
        code: 'unauthorized' as const,
        message: 'Your admin session is invalid or expired. Please sign in again.',
      },
    };
  }
  const db = getAdminClient();
  if (!db) {
    console.error('[admin] service-role client unavailable');
    return {
      ok: false as const,
      result: {
        ok: false as const,
        code: 'config_missing' as const,
        message: 'Database configuration is unavailable. Please check server environment variables.',
      },
    };
  }
  return { ok: true as const, db };
}

export async function updateMessageStatus(formData: FormData): Promise<AdminMessageActionResult> {
  try {
    const auth = await authorizeAdminMessageAction();
    if (!auth.ok) return auth.result;
    const { db } = auth;

    const id = sanitize(formData.get('id'), 64);
    const status = formData.get('status');
    if (!isValidUuid(id) || !isValidContactStatus(status)) {
      return {
        ok: false,
        code: 'invalid_input',
        message: 'Invalid message ID or status value.',
      };
    }

    const { data: existing, error: fetchError } = await db
      .from('contact_messages')
      .select('id, status, read_at')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      console.error(
        '[admin] updateMessageStatus lookup failed:',
        `code=${fetchError.code ?? 'unknown'}`,
        fetchError.message,
      );
      return {
        ok: false,
        code: 'db_error',
        message: 'Unable to load the message from the database. Please try again.',
      };
    }

    if (!existing) {
      return {
        ok: false,
        code: 'not_found',
        message: 'This message could not be found. It may have already been deleted.',
      };
    }

    const payload: { status: ContactStatus; read_at?: string | null } =
      status === 'read'
        ? { status: 'read', read_at: existing.read_at ?? new Date().toISOString() }
        : status === 'new'
          ? { status: 'new', read_at: null }
          : { status };

    const { data, error } = await db
      .from('contact_messages')
      .update(payload)
      .eq('id', id)
      .select('id, status, read_at');

    if (error) {
      console.error(
        '[admin] updateMessageStatus failed:',
        `code=${error.code ?? 'unknown'}`,
        error.message,
      );
      return {
        ok: false,
        code: 'db_error',
        message: 'Failed to update message status. Please try again.',
      };
    }

    if (!data || data.length === 0) {
      return {
        ok: false,
        code: 'not_found',
        message: 'This message could not be found. It may have already been deleted.',
      };
    }

    const updated = data[0];
    revalidatePath('/admin');
    return {
      ok: true,
      id: String(updated.id),
      status: isValidContactStatus(updated.status) ? updated.status : status,
      read_at: typeof updated.read_at === 'string' ? updated.read_at : null,
      message: STATUS_SUCCESS_MESSAGES[status],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unexpected_error';
    console.error('[admin] updateMessageStatus exception:', msg);
    return {
      ok: false,
      code: 'db_error',
      message: 'An unexpected error occurred while updating the message. Please try again.',
    };
  }
}

export async function deleteMessage(formData: FormData): Promise<AdminMessageActionResult> {
  try {
    const auth = await authorizeAdminMessageAction();
    if (!auth.ok) return auth.result;
    const { db } = auth;

    const id = sanitize(formData.get('id'), 64);
    if (!isValidUuid(id)) {
      return {
        ok: false,
        code: 'invalid_input',
        message: 'Invalid message ID.',
      };
    }

    const { data, error } = await db
      .from('contact_messages')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error(
        '[admin] deleteMessage failed:',
        `code=${error.code ?? 'unknown'}`,
        error.message,
      );
      return {
        ok: false,
        code: 'db_error',
        message: 'Failed to delete message. Please try again.',
      };
    }

    if (!data || data.length === 0) {
      return {
        ok: false,
        code: 'not_found',
        message: 'This message could not be found. It may have already been deleted.',
      };
    }

    revalidatePath('/admin');
    return {
      ok: true,
      id: String(data[0].id),
      message: 'Message deleted.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unexpected_error';
    console.error('[admin] deleteMessage exception:', msg);
    return {
      ok: false,
      code: 'db_error',
      message: 'An unexpected error occurred while deleting the message. Please try again.',
    };
  }
}

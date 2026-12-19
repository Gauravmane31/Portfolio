'use server';

import { headers } from 'next/headers';
import { getAdminClient } from '@/lib/supabase/admin';
import {
  consumeRateLimit,
  getHashedClientIp,
  hashContactSubmission,
  hashIdentifier,
} from '@/lib/supabase/security';
import { sendContactNotifications } from '@/lib/email/contactEmails';
import { validateContact, type ContactState } from '@/lib/validation';

const WINDOW_SECONDS = 10 * 60;
const WINDOW_MS = WINDOW_SECONDS * 1000;
const MAX_PER_IP = 5;
const MAX_PER_EMAIL = 3;

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Honeypot: bots fill the hidden field. Pretend success.
  if (String(formData.get('website') ?? '').trim() !== '') {
    return { status: 'success', message: 'Thanks! Your message has been received.' };
  }

  const { ok, data, errors } = validateContact(Object.fromEntries(formData));
  if (!ok) return { status: 'error', message: 'Please fix the highlighted fields.', errors };

  const db = getAdminClient();
  if (!db) {
    console.error('[contact] Supabase env vars missing');
    return { status: 'error', message: 'The contact form isn’t configured yet. Please email me directly.' };
  }

  // Shared atomic DB-backed rate limits (fail closed on RPC error; raw IP is never stored).
  const ipHash = getHashedClientIp(headers());
  const ipLimit = await consumeRateLimit(db, 'contact_ip', ipHash, MAX_PER_IP, WINDOW_SECONDS);
  if (ipLimit.error) {
    return { status: 'error', message: 'Unable to submit right now. Please try again shortly or email me directly.' };
  }
  if (!ipLimit.allowed) {
    return { status: 'error', message: 'Too many messages. Please try again in a few minutes.' };
  }

  const emailHash = hashIdentifier(data.email);
  const emailLimit = await consumeRateLimit(db, 'contact_email', emailHash, MAX_PER_EMAIL, WINDOW_SECONDS);
  if (emailLimit.error) {
    return { status: 'error', message: 'Unable to submit right now. Please try again shortly or email me directly.' };
  }
  if (!emailLimit.allowed) {
    return { status: 'error', message: 'Too many messages from this email. Please try again later.' };
  }

  // Duplicate submission detection inside the active window (prevents double inserts & double emails).
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const submissionHash = hashContactSubmission(data.email, data.subject, data.message);
  const { data: dupRows, error: dupError } = await db
    .from('contact_messages')
    .select('id')
    .eq('submission_hash', submissionHash)
    .gte('created_at', since)
    .limit(1);

  if (dupError) {
    console.error('[contact] duplicate check failed:', dupError.message);
    return { status: 'error', message: 'Unable to verify your submission right now. Please try again shortly.' };
  }
  if (dupRows && dupRows.length > 0) {
    return { status: 'error', message: 'It looks like you already sent this message recently.' };
  }

  // 1. Always persist BEFORE attempting notification delivery.
  const { data: savedRow, error: insertError } = await db
    .from('contact_messages')
    .insert({
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      status: 'new',
      submission_hash: submissionHash,
    })
    .select('id, created_at')
    .single();

  if (insertError || !savedRow?.id) {
    console.error('[contact] insert failed:', insertError?.message ?? 'missing inserted row id');
    return { status: 'error', message: 'Something went wrong. Please try again or email me directly.' };
  }

  // 2. Dispatch transactional notifications independently. Email failure NEVER invalidates saved row.
  const notifyResult = await sendContactNotifications({
    messageId: String(savedRow.id),
    name: data.name,
    email: data.email,
    subject: data.subject,
    message: data.message,
    submittedAt: savedRow.created_at ?? new Date().toISOString(),
  });

  // 3. Best-effort persistence of delivery outcome (safe if Phase 5C migration isn't applied yet).
  const { error: statusError } = await db
    .from('contact_messages')
    .update({
      email_delivery_status: notifyResult.status,
      owner_notified_at: notifyResult.ownerNotifiedAt,
      visitor_ack_at: notifyResult.visitorAckAt,
    })
    .eq('id', savedRow.id);

  if (statusError) {
    console.warn('[contact] failed to record email delivery status:', statusError.message);
  }

  return {
    status: 'success',
    message: 'Thanks! Your message has been received and saved.',
  };
}

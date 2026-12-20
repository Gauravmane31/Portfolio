import type { Metadata } from 'next';
import { getAdminUser } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { isValidContactStatus } from '@/lib/validation';
import AdminMessagesPanel, {
  type AdminContactMessage,
} from '@/components/admin/AdminMessagesPanel';
import {
  addTestimonial,
  deleteTestimonial,
  sendMagicLink,
  setApproved,
  signOut,
  upsertProject,
} from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

const input = 'w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-cyan';
const btn = 'rounded-lg border border-white/15 px-3 py-1.5 text-xs hover:border-cyan hover:text-cyan';

const ERROR_MESSAGES: Record<string, string> = {
  invalid_input: 'One or more fields were missing or invalid.',
  invalid_url: 'Rejected unsafe or malformed URL. Use http(s):// links (or relative / paths where supported).',
  db_error: 'The database operation failed. Please check server logs and try again.',
};

type AdminSearchParams = { sent?: string; authError?: string; error?: string; status?: string };

export default async function AdminPage({ searchParams }: { searchParams: AdminSearchParams }) {
  const user = await getAdminUser();
  const db = getAdminClient();
  const errorText = searchParams.error ? (ERROR_MESSAGES[searchParams.error] ?? 'Operation failed.') : null;

  if (!user) {
    return (
      <section className="mx-auto max-w-md px-5 pb-24 pt-32">
        <h1 className="text-2xl font-semibold">Admin sign-in</h1>
        <p className="mt-2 text-sm text-muted">Enter the admin email to receive a magic link.</p>
        {!db && (
          <p role="alert" className="mt-4 rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            Database environment variables are not configured. Set Supabase keys in your environment before signing in.
          </p>
        )}
        {searchParams.authError && (
          <p role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200">
            Sign-in link was invalid or expired. Please request a new magic link.
          </p>
        )}
        <form action={sendMagicLink} className="card mt-6 space-y-4 p-6">
          <label htmlFor="email" className="block text-sm text-muted">Email</label>
          <input id="email" name="email" type="email" required className={input} />
          <button className={btn}>Send magic link</button>
          {searchParams.sent && (
            <p role="status" className="text-sm text-emerald-300">
              If that address is the admin and configuration is ready, a link is on its way.
            </p>
          )}
        </form>
      </section>
    );
  }

  const [messages, testimonials, projects] = db
    ? await Promise.all([
        db.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(100),
        db.from('testimonials').select('*').order('created_at', { ascending: false }),
        db.from('projects').select('*').order('slug'),
      ])
    : [null, null, null];

  const readError = Boolean(messages?.error || testimonials?.error || projects?.error);
  if (messages?.error) console.error('[admin] contact_messages query failed:', messages.error.message);
  if (testimonials?.error) console.error('[admin] testimonials query failed:', testimonials.error.message);
  if (projects?.error) console.error('[admin] projects query failed:', projects.error.message);

  const allMessages: AdminContactMessage[] = (messages?.data ?? []).map((m) => ({
    id: String(m.id),
    name: String(m.name ?? ''),
    email: String(m.email ?? ''),
    subject: String(m.subject ?? ''),
    message: String(m.message ?? ''),
    status: isValidContactStatus(m.status) ? m.status : 'new',
    read_at: typeof m.read_at === 'string' ? m.read_at : null,
    email_delivery_status:
      typeof m.email_delivery_status === 'string' ? m.email_delivery_status : null,
    created_at: String(m.created_at ?? ''),
  }));
  const activeFilter = isValidContactStatus(searchParams.status) ? searchParams.status : 'all';

  return (
    <section className="mx-auto max-w-5xl space-y-14 px-5 pb-24 pt-28">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Admin dashboard</h1>
        <form action={signOut}><button className={btn}>Sign out ({user.email})</button></form>
      </div>

      {!db && (
        <p role="alert" className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          Supabase service-role configuration is missing. Database reads and mutations are unavailable.
        </p>
      )}
      {errorText && (
        <p role="alert" className="rounded-lg border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200">
          {errorText}
        </p>
      )}
      {readError && (
        <p role="alert" className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          One or more database queries failed. Verify Phase 5B/5C migrations are applied and check server logs.
        </p>
      )}

      <AdminMessagesPanel initialMessages={allMessages} initialFilter={activeFilter} />

      <div>
        <h2 className="mb-4 text-xl font-semibold">Testimonials</h2>
        <ul className="space-y-3">
          {testimonials?.data?.map((t) => (
            <li key={t.id} className="card flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="max-w-xl text-sm">
                <p>“{t.quote}”</p>
                <p className="mt-1 text-muted">{t.author}{t.role ? `, ${t.role}` : ''} · {t.approved ? 'approved' : 'pending'}</p>
              </div>
              <div className="flex gap-2">
                <form action={setApproved}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="approved" value={String(!t.approved)} />
                  <button className={btn}>{t.approved ? 'Unapprove' : 'Approve'}</button>
                </form>
                <form action={deleteTestimonial}><input type="hidden" name="id" value={t.id} /><button className={btn}>Delete</button></form>
              </div>
            </li>
          ))}
        </ul>
        <form action={addTestimonial} className="card mt-5 grid gap-3 p-4 sm:grid-cols-2">
          <input name="author" placeholder="Author" required className={input} />
          <input name="role" placeholder="Role (optional)" className={input} />
          <input name="avatar_url" placeholder="Avatar URL (https://... or /...)" className={`${input} sm:col-span-2`} />
          <textarea name="quote" placeholder="Real quote (never invent)" required rows={3} className={`${input} sm:col-span-2`} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="approved" /> Approved</label>
          <button className={`${btn} justify-self-end`}>Add testimonial</button>
        </form>
      </div>

      <div>
        <h2 className="mb-1 text-xl font-semibold">Projects</h2>
        <p className="mb-4 text-sm text-muted">
          Overrides GitHub/live URLs and image paths for a slug in the static config ({projects?.data?.map((p) => p.slug).join(', ') || 'none saved yet'}).
        </p>
        <form action={upsertProject} className="card grid gap-3 p-4 sm:grid-cols-2">
          <input name="slug" placeholder="slug (e.g. forgesim)" required className={input} />
          <input name="title" placeholder="Title (optional metadata)" className={input} />
          <input name="github_url" placeholder="GitHub URL (https://...)" className={input} />
          <input name="live_url" placeholder="Live URL (https://...)" className={input} />
          <input name="tech" placeholder="Tech (comma separated)" className={input} />
          <input name="image_paths" placeholder="Image URLs (comma separated)" className={input} />
          <textarea name="description" placeholder="Description (optional metadata)" rows={3} className={`${input} sm:col-span-2`} />
          <button className={`${btn} justify-self-end sm:col-span-2`}>Save project</button>
        </form>
      </div>
    </section>
  );
}

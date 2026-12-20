'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { deleteMessage, updateMessageStatus } from '@/app/actions/admin';
import { CONTACT_STATUSES, type ContactStatus } from '@/lib/validation';

export type AdminContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  read_at: string | null;
  email_delivery_status: string | null;
  created_at: string;
};

type MessageFilter = 'all' | ContactStatus;

type Feedback = {
  kind: 'success' | 'error';
  text: string;
} | null;

const BTN =
  'rounded-lg border border-white/15 px-3 py-1.5 text-xs transition hover:border-cyan hover:text-cyan disabled:cursor-not-allowed disabled:opacity-50';

const STATUS_BADGE: Record<ContactStatus, string> = {
  new: 'border-cyan/50 bg-cyan/10 text-cyan',
  read: 'border-white/20 bg-white/5 text-ink/90',
  replied: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300',
  archived: 'border-white/10 bg-white/[0.03] text-muted',
};

const EMAIL_BADGE: Record<string, string> = {
  sent: 'border-emerald-400/30 text-emerald-300',
  partial: 'border-amber-400/40 text-amber-200',
  failed: 'border-red-400/40 text-red-200',
  skipped: 'border-white/15 text-muted',
  pending: 'border-cyan/25 text-cyan/80',
};

const ACTION_LABELS: Record<ContactStatus, string> = {
  new: 'Mark as New',
  read: 'Mark as Read',
  replied: 'Mark as Replied',
  archived: 'Archive',
};

const PENDING_LABELS: Record<ContactStatus, string> = {
  new: 'Updating…',
  read: 'Marking read…',
  replied: 'Marking replied…',
  archived: 'Archiving…',
};

const FILTER_TABS: readonly MessageFilter[] = ['all', ...CONTACT_STATUSES];

export default function AdminMessagesPanel({
  initialMessages,
  initialFilter,
}: {
  initialMessages: AdminContactMessage[];
  initialFilter: MessageFilter;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<AdminContactMessage[]>(initialMessages);
  const [activeFilter, setActiveFilter] = useState<MessageFilter>(initialFilter);
  const [pendingById, setPendingById] = useState<Record<string, ContactStatus | 'delete'>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const inFlightRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    setActiveFilter(initialFilter);
  }, [initialFilter]);

  const statusCounts: Record<MessageFilter, number> = {
    all: messages.length,
    new: messages.filter((m) => m.status === 'new').length,
    read: messages.filter((m) => m.status === 'read').length,
    replied: messages.filter((m) => m.status === 'replied').length,
    archived: messages.filter((m) => m.status === 'archived').length,
  };

  const filteredMessages =
    activeFilter === 'all' ? messages : messages.filter((m) => m.status === activeFilter);

  async function handleStatusUpdate(messageId: string, nextStatus: ContactStatus) {
    if (inFlightRef.current.has(messageId)) return;

    inFlightRef.current.add(messageId);
    setPendingById((prev) => ({ ...prev, [messageId]: nextStatus }));
    setConfirmDeleteId((current) => (current === messageId ? null : current));
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.set('id', messageId);
      formData.set('status', nextStatus);

      const result = await updateMessageStatus(formData);
      if (!result.ok) {
        setFeedback({ kind: 'error', text: result.message });
        return;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: result.status ?? nextStatus,
                read_at: result.read_at !== undefined ? result.read_at : m.read_at,
              }
            : m,
        ),
      );
      setFeedback({ kind: 'success', text: result.message });
      router.refresh();
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Unable to reach the server. Please reload the page and try again.',
      });
    } finally {
      inFlightRef.current.delete(messageId);
      setPendingById((prev) => {
        const next = { ...prev };
        delete next[messageId];
        return next;
      });
    }
  }

  async function handleDeleteConfirmed(messageId: string) {
    if (inFlightRef.current.has(messageId)) return;

    inFlightRef.current.add(messageId);
    setPendingById((prev) => ({ ...prev, [messageId]: 'delete' }));
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.set('id', messageId);

      const result = await deleteMessage(formData);
      if (!result.ok) {
        setFeedback({ kind: 'error', text: result.message });
        return;
      }

      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      setConfirmDeleteId(null);
      setFeedback({ kind: 'success', text: result.message });
      router.refresh();
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Unable to reach the server. Please reload the page and try again.',
      });
    } finally {
      inFlightRef.current.delete(messageId);
      setPendingById((prev) => {
        const next = { ...prev };
        delete next[messageId];
        return next;
      });
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Contact messages ({filteredMessages.length})</h2>
        <nav aria-label="Filter messages by status" className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <Link
              key={tab}
              href={tab === 'all' ? '/admin' : `/admin?status=${tab}`}
              onClick={() => setActiveFilter(tab)}
              aria-current={activeFilter === tab ? 'true' : undefined}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] capitalize transition ${
                activeFilter === tab
                  ? 'border-cyan/60 bg-cyan/15 text-cyan'
                  : 'border-white/10 text-muted hover:border-cyan/30 hover:text-ink'
              }`}
            >
              {tab} ({statusCounts[tab]})
            </Link>
          ))}
        </nav>
      </div>

      {feedback && (
        <p
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          aria-live={feedback.kind === 'error' ? 'assertive' : 'polite'}
          className={`mb-4 rounded-lg border p-3 text-sm ${
            feedback.kind === 'error'
              ? 'border-red-400/40 bg-red-500/10 text-red-200'
              : 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <ul className="space-y-3">
        {filteredMessages.map((m) => {
          const emailStatus =
            m.email_delivery_status && EMAIL_BADGE[m.email_delivery_status]
              ? m.email_delivery_status
              : null;
          const pendingAction = pendingById[m.id];
          const isPending = Boolean(pendingAction);
          const isConfirmingDelete = confirmDeleteId === m.id;

          return (
            <li
              key={m.id}
              aria-busy={isPending || undefined}
              className={`card p-4 ${m.status === 'new' ? 'border-cyan/35' : ''}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p>
                  <strong>{m.name}</strong> ·{' '}
                  <a className="text-cyan" href={`mailto:${m.email}`}>
                    {m.email}
                  </a>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${STATUS_BADGE[m.status]}`}
                  >
                    {m.status}
                  </span>
                  {emailStatus && (
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${EMAIL_BADGE[emailStatus]}`}
                    >
                      email: {emailStatus}
                    </span>
                  )}
                  <time
                    dateTime={m.created_at}
                    suppressHydrationWarning
                    className="font-mono text-xs text-muted"
                  >
                    {new Date(m.created_at).toLocaleString()}
                  </time>
                </div>
              </div>
              <p className="mt-1 font-medium">{m.subject}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{m.message}</p>
              {m.read_at && (
                <p className="mt-2 font-mono text-[11px] text-muted">
                  Read{' '}
                  <time dateTime={m.read_at} suppressHydrationWarning>
                    {new Date(m.read_at).toLocaleString()}
                  </time>
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {CONTACT_STATUSES.filter((nextStatus) => nextStatus !== m.status).map(
                  (nextStatus) => (
                    <button
                      key={nextStatus}
                      type="button"
                      disabled={isPending}
                      aria-busy={pendingAction === nextStatus || undefined}
                      onClick={() => void handleStatusUpdate(m.id, nextStatus)}
                      className={BTN}
                    >
                      {pendingAction === nextStatus
                        ? PENDING_LABELS[nextStatus]
                        : ACTION_LABELS[nextStatus]}
                    </button>
                  ),
                )}

                {isConfirmingDelete ? (
                  <div
                    role="group"
                    aria-label="Confirm message deletion"
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && !isPending) {
                        setConfirmDeleteId(null);
                      }
                    }}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-red-400/35 bg-red-500/10 px-2.5 py-1"
                  >
                    <span className="text-xs text-red-100">Delete permanently?</span>
                    <button
                      type="button"
                      disabled={isPending}
                      aria-busy={pendingAction === 'delete' || undefined}
                      onClick={() => void handleDeleteConfirmed(m.id)}
                      className="rounded-md border border-red-400/60 bg-red-500/20 px-2.5 py-1 text-xs font-medium text-red-100 transition hover:bg-red-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {pendingAction === 'delete' ? 'Deleting…' : 'Confirm delete'}
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-md border border-white/15 px-2.5 py-1 text-xs text-ink transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setConfirmDeleteId(m.id);
                      setFeedback(null);
                    }}
                    className={`${BTN} border-red-400/30 text-red-200 hover:border-red-400`}
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {!filteredMessages.length && (
          <li className="text-sm text-muted">
            {activeFilter === 'all' ? 'No messages yet.' : `No ${activeFilter} messages.`}
          </li>
        )}
      </ul>
    </div>
  );
}

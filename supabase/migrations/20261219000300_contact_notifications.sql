-- Phase 5C: Email notification delivery tracking columns on contact_messages.
-- Non-destructive & idempotent: safe for already-populated databases.

alter table public.contact_messages
  add column if not exists owner_notified_at timestamptz,
  add column if not exists visitor_ack_at timestamptz,
  add column if not exists email_delivery_status text not null default 'pending';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'contact_messages_email_delivery_status_check'
  ) then
    alter table public.contact_messages
      add constraint contact_messages_email_delivery_status_check
      check (email_delivery_status in ('pending', 'sent', 'partial', 'failed', 'skipped'));
  end if;
end $$;

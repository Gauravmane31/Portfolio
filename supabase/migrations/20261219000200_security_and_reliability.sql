-- Phase 5B: Security hardening, atomic rate limiting, lifecycle columns, constraints, and indexes.
-- Non-destructive & idempotent: preserves all existing rows.
-- IMPORTANT: Do NOT apply blindly until you have reviewed pre-migration checks in supabase/README.md.
-- IMPORTANT: Set app_metadata.role = 'admin' on your verified Supabase Auth user before relying on
-- direct authenticated RLS queries. Until set, is_portfolio_admin() fails closed (returns false).

-- ---------------------------------------------------------------------------
-- 1. Verified admin authorization helper (fail-closed)
-- ---------------------------------------------------------------------------
create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    auth.role() = 'authenticated'
    and coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Shared atomic rate-limiting table & RPC (service-role only)
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limits (
  bucket text not null check (char_length(bucket) between 1 and 64),
  key_hash text not null check (char_length(key_hash) between 16 and 128),
  window_start timestamptz not null default now(),
  count integer not null default 0 check (count >= 0),
  primary key (bucket, key_hash)
);

alter table public.rate_limits enable row level security;
-- Zero anon/authenticated policies: strictly accessible via service_role.

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_key_hash text,
  p_max_requests integer,
  p_window_seconds integer
)
returns table(allowed boolean, remaining integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window interval := make_interval(secs => greatest(1, p_window_seconds));
  v_count integer;
begin
  if p_max_requests < 1 then
    return query select false, 0;
    return;
  end if;

  insert into public.rate_limits (bucket, key_hash, window_start, count)
  values (p_bucket, p_key_hash, v_now, 1)
  on conflict (bucket, key_hash) do update
    set
      count = case
        when public.rate_limits.window_start + v_window <= v_now then 1
        else public.rate_limits.count + 1
      end,
      window_start = case
        when public.rate_limits.window_start + v_window <= v_now then v_now
        else public.rate_limits.window_start
      end
  returning public.rate_limits.count into v_count;

  return query select (v_count <= p_max_requests), greatest(0, p_max_requests - v_count);
end;
$$;

revoke all on function public.consume_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- 3. contact_messages hardening
-- ---------------------------------------------------------------------------
alter table public.contact_messages
  add column if not exists status text not null default 'new',
  add column if not exists read_at timestamptz,
  add column if not exists submission_hash text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'contact_messages_status_check'
  ) then
    alter table public.contact_messages
      add constraint contact_messages_status_check
      check (status in ('new', 'read', 'replied', 'archived'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'contact_messages_email_length_check'
  ) then
    alter table public.contact_messages
      add constraint contact_messages_email_length_check
      check (char_length(email) <= 200) not valid;
  end if;
end $$;

create index if not exists contact_messages_created_at_idx
  on public.contact_messages (created_at desc);

create index if not exists contact_messages_email_created_idx
  on public.contact_messages (email, created_at desc);

create index if not exists contact_messages_status_created_idx
  on public.contact_messages (status, created_at desc);

create index if not exists contact_messages_dedup_idx
  on public.contact_messages (submission_hash, created_at desc)
  where submission_hash is not null;

-- Remove unnecessary direct anonymous INSERT policy (all inserts go through server action via service_role).
drop policy if exists "public can insert messages" on public.contact_messages;
drop policy if exists "admin reads messages" on public.contact_messages;
drop policy if exists "admin deletes messages" on public.contact_messages;
drop policy if exists "admin updates messages" on public.contact_messages;

create policy "admin reads messages"
  on public.contact_messages for select to authenticated
  using (public.is_portfolio_admin());

create policy "admin updates messages"
  on public.contact_messages for update to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

create policy "admin deletes messages"
  on public.contact_messages for delete to authenticated
  using (public.is_portfolio_admin());

-- ---------------------------------------------------------------------------
-- 4. testimonials hardening
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'testimonials_author_length_check'
  ) then
    alter table public.testimonials
      add constraint testimonials_author_length_check
      check (char_length(author) between 1 and 100) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'testimonials_role_length_check'
  ) then
    alter table public.testimonials
      add constraint testimonials_role_length_check
      check (role is null or char_length(role) <= 150) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'testimonials_quote_length_check'
  ) then
    alter table public.testimonials
      add constraint testimonials_quote_length_check
      check (char_length(quote) between 1 and 1000) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'testimonials_avatar_url_scheme_check'
  ) then
    alter table public.testimonials
      add constraint testimonials_avatar_url_scheme_check
      check (
        avatar_url is null
        or avatar_url ~* '^https?://'
        or (avatar_url like '/%' and avatar_url not like '//%')
      ) not valid;
  end if;
end $$;

create index if not exists testimonials_approved_created_idx
  on public.testimonials (approved, created_at desc);

drop policy if exists "public reads approved testimonials" on public.testimonials;
drop policy if exists "admin manages testimonials" on public.testimonials;

create policy "public reads approved testimonials"
  on public.testimonials for select to anon, authenticated
  using (approved = true);

create policy "admin manages testimonials"
  on public.testimonials for all to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

-- ---------------------------------------------------------------------------
-- 5. projects hardening
-- ---------------------------------------------------------------------------
alter table public.projects
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'projects_github_url_scheme_check'
  ) then
    alter table public.projects
      add constraint projects_github_url_scheme_check
      check (github_url is null or github_url ~* '^https?://') not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'projects_live_url_scheme_check'
  ) then
    alter table public.projects
      add constraint projects_live_url_scheme_check
      check (live_url is null or live_url ~* '^https?://') not valid;
  end if;
end $$;

drop policy if exists "public reads projects" on public.projects;
drop policy if exists "admin writes projects" on public.projects;

create policy "public reads projects"
  on public.projects for select to anon, authenticated
  using (true);

create policy "admin writes projects"
  on public.projects for all to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

-- ---------------------------------------------------------------------------
-- 6. profiles policy hardening (unused table preserved; admin write tightened)
-- ---------------------------------------------------------------------------
drop policy if exists "public reads profiles" on public.profiles;
drop policy if exists "admin writes profiles" on public.profiles;

create policy "public reads profiles"
  on public.profiles for select to anon, authenticated
  using (true);

create policy "admin writes profiles"
  on public.profiles for all to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

-- ---------------------------------------------------------------------------
-- 7. Storage bucket limits & policy hardening (portfolio-media)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

drop policy if exists "public reads media" on storage.objects;
drop policy if exists "admin writes media" on storage.objects;

create policy "public reads media"
  on storage.objects for select
  using (bucket_id = 'portfolio-media');

create policy "admin writes media"
  on storage.objects for all to authenticated
  using (bucket_id = 'portfolio-media' and public.is_portfolio_admin())
  with check (bucket_id = 'portfolio-media' and public.is_portfolio_admin());

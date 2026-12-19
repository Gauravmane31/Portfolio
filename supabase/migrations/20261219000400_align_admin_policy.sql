-- Phase 6: Align SQL admin authorization with application getAdminUser() policy.
-- Requires: authenticated non-anonymous user AND server-managed app_metadata.role = 'admin'.
-- Non-destructive and idempotent.

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    auth.role() = 'authenticated'
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    and coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated, service_role;

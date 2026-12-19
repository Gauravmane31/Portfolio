-- DEPRECATED REFERENCE ONLY:
-- Use the versioned migrations in supabase/migrations/ (see supabase/README.md).
-- Retained as historical snapshot of the pre-Phase-5B schema.
-- Run in the Supabase SQL editor. Replace the admin email if it changes.
create extension if not exists pgcrypto;

create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  subject text not null check (char_length(subject) between 1 and 150),
  message text not null check (char_length(message) between 10 and 3000),
  created_at timestamptz not null default now()
);

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  role text,
  quote text not null,
  avatar_url text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text,
  description text,
  tech text[] default '{}',
  github_url text,
  live_url text,
  image_paths text[] default '{}'
);

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null
);

alter table contact_messages enable row level security;
alter table testimonials enable row level security;
alter table projects enable row level security;
alter table profiles enable row level security;

-- contact_messages: anyone may insert, only admin may read/delete
create policy "public can insert messages" on contact_messages for insert to anon, authenticated with check (true);
create policy "admin reads messages" on contact_messages for select to authenticated
  using ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com');
create policy "admin deletes messages" on contact_messages for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com');

-- testimonials: public sees approved only, admin has full rights
create policy "public reads approved testimonials" on testimonials for select to anon, authenticated using (approved = true);
create policy "admin manages testimonials" on testimonials for all to authenticated
  using ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com');

-- projects / profiles: public read, admin write
create policy "public reads projects" on projects for select to anon, authenticated using (true);
create policy "admin writes projects" on projects for all to authenticated
  using ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com');
create policy "public reads profiles" on profiles for select to anon, authenticated using (true);
create policy "admin writes profiles" on profiles for all to authenticated
  using ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com');

-- Storage bucket for images (public read, admin write)
insert into storage.buckets (id, name, public) values ('portfolio-media', 'portfolio-media', true)
  on conflict (id) do nothing;
create policy "public reads media" on storage.objects for select using (bucket_id = 'portfolio-media');
create policy "admin writes media" on storage.objects for all to authenticated
  using (bucket_id = 'portfolio-media' and (auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com')
  with check (bucket_id = 'portfolio-media' and (auth.jwt() ->> 'email') = 'gauravmane4566@gmail.com');

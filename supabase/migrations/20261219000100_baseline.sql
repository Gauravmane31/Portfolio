-- Baseline migration matching the original portfolio/supabase/schema.sql.
-- Safe and idempotent for already-populated databases (no table drops or resets).

create extension if not exists pgcrypto;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  subject text not null check (char_length(subject) between 1 and 150),
  message text not null check (char_length(message) between 10 and 3000),
  created_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  role text,
  quote text not null,
  avatar_url text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text,
  description text,
  tech text[] default '{}',
  github_url text,
  live_url text,
  image_paths text[] default '{}'
);

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null
);

alter table public.contact_messages enable row level security;
alter table public.testimonials enable row level security;
alter table public.projects enable row level security;
alter table public.profiles enable row level security;

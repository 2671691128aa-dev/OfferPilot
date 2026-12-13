-- Run this once in the Supabase SQL Editor for the project used by the API.
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password text not null,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

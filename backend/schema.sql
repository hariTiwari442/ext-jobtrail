-- Job Hunt Tracker — Supabase Schema
-- Run this in your Supabase project's SQL editor

-- Jobs table
create table if not exists public.jobs (
  id           uuid default gen_random_uuid() primary key,
  user_id      uuid references auth.users(id) on delete cascade not null,
  title        text not null,
  company      text not null,
  url          text,
  status       text not null default 'wishlist'
               check (status in ('wishlist', 'applied', 'interview', 'offer', 'rejected')),
  notes        text,
  salary_range text,
  location     text,
  job_type     text check (job_type in ('remote', 'hybrid', 'onsite')),
  applied_at   timestamptz,
  created_at   timestamptz default now() not null,
  updated_at   timestamptz default now() not null
);

-- Row Level Security: users can only see and edit their own jobs
alter table public.jobs enable row level security;

create policy "Users can select their own jobs"
  on public.jobs for select
  using (auth.uid() = user_id);

create policy "Users can insert their own jobs"
  on public.jobs for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own jobs"
  on public.jobs for update
  using (auth.uid() = user_id);

create policy "Users can delete their own jobs"
  on public.jobs for delete
  using (auth.uid() = user_id);

-- Index for faster queries by user
create index if not exists jobs_user_id_idx on public.jobs(user_id);
create index if not exists jobs_status_idx  on public.jobs(user_id, status);
create index if not exists jobs_created_idx on public.jobs(user_id, created_at desc);

-- Auto-update updated_at on any row change
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger on_jobs_updated
  before update on public.jobs
  for each row execute procedure public.handle_updated_at();

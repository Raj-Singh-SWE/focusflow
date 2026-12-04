-- Run this SQL in your Supabase Project -> SQL Editor

create table if not exists public.tasks (
  id text primary key,
  user_id text not null,
  title text not null,
  tag text default '#Code',
  estimated_mins integer not null default 25,
  urgency integer not null default 3,
  completed boolean not null default false,
  subtasks jsonb not null default '[]'::jsonb,
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists tasks_user_id_idx on public.tasks (user_id);

create table if not exists public.focus_sessions (
  id text primary key,
  user_id text not null,
  task_id text,
  duration_seconds integer not null,
  completed_at bigint not null,
  mode text not null
);

create index if not exists focus_sessions_user_id_idx on public.focus_sessions (user_id);

-- Enable Row-Level Security (RLS)
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;

-- Note: If using Supabase Auth JWT, restrict with (auth.uid()::text = user_id).
-- If using client-side Google Identity Services user_id, allow anon/authenticated access scoped by your app:
create policy "Allow app tasks access" on public.tasks
  for all using (true) with check (true);

create policy "Allow app sessions access" on public.focus_sessions
  for all using (true) with check (true);

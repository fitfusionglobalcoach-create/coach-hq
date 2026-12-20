-- Coach HQ · Supabase schema (run once in the SQL editor of a NEW, dedicated project).
-- One row per user holding the whole app data as JSON. Row Level Security
-- makes each row readable and writable only by its owner.

create table if not exists public.coach_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.coach_state enable row level security;

create policy "own row: read"   on public.coach_state for select using (auth.uid() = user_id);
create policy "own row: insert" on public.coach_state for insert with check (auth.uid() = user_id);
create policy "own row: update" on public.coach_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- No delete policy: the app never deletes the row.

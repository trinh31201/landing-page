-- Free plan: about 30 minutes with Ora a week, counted in replies (back-and-forths), not by the clock.
-- One row per conversation the server allowed. Only the server writes here (with the service
-- role key), so people can read their own usage but can't change it.
-- Run once in the Supabase SQL editor (safe to re-run).

create table if not exists public.ora_sessions (
  conversation_id text primary key,
  user_id         uuid not null references auth.users (id) on delete cascade,
  mode            text not null check (mode in ('chat', 'call')),
  replies         integer check (replies >= 0),  -- null until the conversation is counted
  started_at      timestamptz not null default now()
);

create index if not exists ora_sessions_user_started_idx
  on public.ora_sessions (user_id, started_at desc);

alter table public.ora_sessions enable row level security;

drop policy if exists "Users read their own sessions" on public.ora_sessions;
create policy "Users read their own sessions"
  on public.ora_sessions for select using (auth.uid() = user_id);

revoke all on public.ora_sessions from anon, authenticated;
grant select on public.ora_sessions to authenticated;

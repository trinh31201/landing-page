-- Messages from "Contact us" in the app. Run once in the Supabase SQL editor (safe to re-run).
-- People can send and read their own messages; read them all in the Supabase dashboard.

create table if not exists public.ora_feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic      text not null check (length(topic) between 1 and 60),
  message    text not null check (length(message) between 1 and 5000),
  created_at timestamptz not null default now()
);

alter table public.ora_feedback enable row level security;

drop policy if exists "Users send feedback" on public.ora_feedback;
create policy "Users send feedback"
  on public.ora_feedback for insert with check (auth.uid() = user_id);

drop policy if exists "Users read their own feedback" on public.ora_feedback;
create policy "Users read their own feedback"
  on public.ora_feedback for select using (auth.uid() = user_id);

grant select, insert on public.ora_feedback to authenticated;

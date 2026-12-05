-- Ora conversation memory. Run once in the Supabase SQL editor (safe to re-run).
-- Creates the tables the app uses and copies rows over from the older public.conversations
-- table. The old table is left untouched; drop it yourself once you've checked the copy.

-- 1. One row per ElevenLabs conversation, owned by a signed-in user.
create table if not exists public.ora_conversations (
  conversation_id   text primary key,
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mode              text not null check (mode in ('chat', 'call')),
  status            text not null default 'pending',
  title             text,
  summary           text,
  user_profile      text,
  analysis          text,
  what_user_learned text,
  transcript        jsonb not null default '[]'::jsonb,
  duration_secs     integer,
  memory_merged     boolean not null default false,  -- folded into ora_memory yet?
  started_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists ora_conversations_user_started_idx
  on public.ora_conversations (user_id, started_at desc);

alter table public.ora_conversations enable row level security;

drop policy if exists "Users read their own conversations" on public.ora_conversations;
create policy "Users read their own conversations"
  on public.ora_conversations for select using (auth.uid() = user_id);

drop policy if exists "Users add their own conversations" on public.ora_conversations;
create policy "Users add their own conversations"
  on public.ora_conversations for insert with check (auth.uid() = user_id);

drop policy if exists "Users update their own conversations" on public.ora_conversations;
create policy "Users update their own conversations"
  on public.ora_conversations for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete their own conversations" on public.ora_conversations;
create policy "Users delete their own conversations"
  on public.ora_conversations for delete using (auth.uid() = user_id);

-- 2. Ora's running memory of each user: one row, updated after every conversation,
--    either by Ora itself (update_memory tool) or by the server's merge step.
create table if not exists public.ora_memory (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  user_profile text,
  analysis     text,
  source       text,          -- 'ora_tool' or 'server_merge'
  updated_at   timestamptz not null default now()
);

alter table public.ora_memory enable row level security;

drop policy if exists "Users read their own memory" on public.ora_memory;
create policy "Users read their own memory"
  on public.ora_memory for select using (auth.uid() = user_id);

drop policy if exists "Users add their own memory" on public.ora_memory;
create policy "Users add their own memory"
  on public.ora_memory for insert with check (auth.uid() = user_id);

drop policy if exists "Users update their own memory" on public.ora_memory;
create policy "Users update their own memory"
  on public.ora_memory for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete their own memory" on public.ora_memory;
create policy "Users delete their own memory"
  on public.ora_memory for delete using (auth.uid() = user_id);

-- 3. Copy existing rows from the old table, if it exists. Copied rows count as finished;
--    they get folded into ora_memory on each user's next visit.
do $$
begin
  if to_regclass('public.conversations') is not null then
    insert into public.ora_conversations
      (conversation_id, user_id, mode, status, summary, user_profile, analysis, transcript, started_at, updated_at)
    select
      c.id,
      c.user_id,
      case when c.mode in ('chat', 'call') then c.mode else 'chat' end,
      'done',
      c.summary,
      c.user_profile,
      c.analysis,
      coalesce(c.transcript, '[]'::jsonb),
      coalesce(c.started_at, now()),
      coalesce(c.updated_at, now())
    from public.conversations c
    where c.user_id is not null
    on conflict (conversation_id) do nothing;
  end if;
end $$;

-- 4. Let signed-in users reach the tables through the API (row level security above
--    still limits each user to their own rows). Visitors who aren't signed in get nothing.
grant select, insert, update, delete on public.ora_conversations to authenticated;
grant select, insert, update, delete on public.ora_memory to authenticated;

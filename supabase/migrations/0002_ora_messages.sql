-- Ora chat messages: one row per message, saved the moment it's sent or received,
-- like any chat app. Run once in the Supabase SQL editor (safe to re-run).

create table if not exists public.ora_messages (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  conversation_id text,                       -- the ElevenLabs session it belongs to
  role            text not null check (role in ('user', 'ora')),
  text            text not null check (length(text) between 1 and 20000),
  via             text not null default 'chat' check (via in ('chat', 'call')),
  created_at      timestamptz not null default now()
);

create index if not exists ora_messages_user_created_idx
  on public.ora_messages (user_id, created_at desc);

alter table public.ora_messages enable row level security;

drop policy if exists "Users read their own messages" on public.ora_messages;
create policy "Users read their own messages"
  on public.ora_messages for select using (auth.uid() = user_id);

drop policy if exists "Users add their own messages" on public.ora_messages;
create policy "Users add their own messages"
  on public.ora_messages for insert with check (auth.uid() = user_id);

drop policy if exists "Users delete their own messages" on public.ora_messages;
create policy "Users delete their own messages"
  on public.ora_messages for delete using (auth.uid() = user_id);

grant select, insert, delete on public.ora_messages to authenticated;

-- Bring over messages from conversations saved before this table existed.
-- Their exact times weren't kept, so they're spaced one second apart from the conversation's start.
insert into public.ora_messages (user_id, conversation_id, role, text, via, created_at)
select
  c.user_id,
  c.conversation_id,
  case when coalesce(line->>'from', line->>'role') = 'user' then 'user' else 'ora' end,
  coalesce(line->>'text', line->>'message'),
  c.mode,
  c.started_at + make_interval(secs => (ordinality - 1))
from public.ora_conversations c
cross join lateral jsonb_array_elements(c.transcript) with ordinality as t(line, ordinality)
where coalesce(line->>'text', line->>'message', '') <> ''
  and not exists (select 1 from public.ora_messages m where m.conversation_id = c.conversation_id);

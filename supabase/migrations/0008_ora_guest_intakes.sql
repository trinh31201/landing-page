-- Welcome answers from people who aren't signed in, with the clue Ora found, so the founder can see
-- what guests say. One row per run through the questions. If the guest signs in afterwards, user_id
-- links the row to their account. Only the server reads or writes here (service role key); the
-- server deletes rows older than 90 days, as the privacy policy says.
-- Run once in the Supabase SQL editor (safe to re-run).

create table if not exists public.ora_guest_intakes (
  id          uuid primary key,
  answers     text not null,
  clue        jsonb,
  user_id     uuid references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists ora_guest_intakes_created_idx on public.ora_guest_intakes (created_at desc);

alter table public.ora_guest_intakes enable row level security;
-- No policies: browsers can't read or write this table, only the server.
revoke all on public.ora_guest_intakes from anon, authenticated;
-- Newer Supabase projects don't grant new tables to the server's role automatically.
grant select, insert, update, delete on public.ora_guest_intakes to service_role;

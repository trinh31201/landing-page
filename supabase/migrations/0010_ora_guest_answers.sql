-- Each answer a guest gives to the welcome questions, saved when they tap Continue, so the founder
-- can see answers from people who stop partway and how far each guest got. One row per guest run
-- (guest_id, same id as ora_guest_intakes) per question. Only the server reads or writes here
-- (service role key); the server deletes rows older than 90 days, as the privacy policy says.
-- Run once in the Supabase SQL editor (safe to re-run).

create table if not exists public.ora_guest_answers (
  guest_id    uuid not null,
  question_id text not null check (length(question_id) between 1 and 40),
  step        int  not null check (step between 1 and 50),
  question    text not null check (length(question) <= 500),
  answer      text not null check (length(answer) <= 4000),
  user_id     uuid references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (guest_id, question_id)
);

create index if not exists ora_guest_answers_created_idx on public.ora_guest_answers (created_at desc);

alter table public.ora_guest_answers enable row level security;
-- No policies: browsers can't read or write this table, only the server.
revoke all on public.ora_guest_answers from anon, authenticated;
-- Newer Supabase projects don't grant new tables to the server's role automatically.
grant select, insert, update, delete on public.ora_guest_answers to service_role;

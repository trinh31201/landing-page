-- Answers to the app's welcome questions: one row per person per question, saved as they tap
-- Continue (and updated if they go back and change it), so answers are kept even if they stop
-- partway. Corrections on "What's not quite right?" are saved too, as fix_1, fix_2 and so on.
-- Run once in the Supabase SQL editor (safe to re-run).

create table if not exists public.ora_intake_answers (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id text not null check (length(question_id) between 1 and 40),
  question    text not null check (length(question) between 1 and 500),
  answer      text not null default '' check (length(answer) <= 5000),
  picks       text[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);

alter table public.ora_intake_answers enable row level security;

drop policy if exists "Users read their own answers" on public.ora_intake_answers;
create policy "Users read their own answers"
  on public.ora_intake_answers for select using (auth.uid() = user_id);

drop policy if exists "Users add their own answers" on public.ora_intake_answers;
create policy "Users add their own answers"
  on public.ora_intake_answers for insert with check (auth.uid() = user_id);

drop policy if exists "Users change their own answers" on public.ora_intake_answers;
create policy "Users change their own answers"
  on public.ora_intake_answers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete their own answers" on public.ora_intake_answers;
create policy "Users delete their own answers"
  on public.ora_intake_answers for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.ora_intake_answers to authenticated;

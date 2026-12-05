-- Lets a signed-in person delete their own account. Their conversations, messages and
-- Ora's memory of them go with it (those tables cascade on auth.users).
-- Run once in the Supabase SQL editor (safe to re-run).

create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

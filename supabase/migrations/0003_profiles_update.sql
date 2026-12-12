-- Let people change their username from /compte. The check constraint and
-- unique index from 0002 still guard the value; RLS only pins the row.
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

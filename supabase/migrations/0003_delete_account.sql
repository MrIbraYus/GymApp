-- Lets a signed-in person delete their own account and all cloud data from the app.
-- Every FitR table references auth.users with ON DELETE CASCADE, so removing the auth row removes it all
-- (routines, tombstones, workouts, plan/favourites and push subscriptions). Safe to re-run.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

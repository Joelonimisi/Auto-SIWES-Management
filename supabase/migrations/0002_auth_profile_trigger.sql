-- Auto-SIWES-Management — create a profiles row for every new auth user.
--
-- 0001_init.sql defined public.profiles but nothing populated it: signup
-- only stored full_name/role in auth user metadata, so new users had no
-- profile row and every RLS feature (and admin promotion) silently failed.
-- The app also backstops this in lib/profile.ts, but the trigger is the
-- correct place: it runs for every signup path, including email
-- confirmation, before the user ever logs in.
--
-- Run once in the Supabase SQL editor (after 0001_init.sql). Safe to
-- re-run: function/trigger are replaced and inserts ignore conflicts.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    -- Whitelist: self-signup can only ever create student/company.
    -- Admin is granted afterwards by an existing admin / SQL editor.
    case when requested_role = 'company' then 'company'::public.user_role
         else 'student'::public.user_role end,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1),
      'SIWES user'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill any auth users created before this migration.
insert into public.profiles (id, role, full_name)
select
  u.id,
  case when u.raw_user_meta_data ->> 'role' = 'company'
       then 'company'::public.user_role
       else 'student'::public.user_role end,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(u.email, ''), '@', 1),
    'SIWES user'
  )
from auth.users u
on conflict (id) do nothing;

-- Auto-SIWES-Management — Week 4: reports hardening + deadline auto-close
--
-- Run in the Supabase SQL editor AFTER 0001–0004. Safe to re-run.
--
-- What this adds:
--   1. One open report per reporter per target (partial unique index), so
--      the same user cannot flood the moderation queue with duplicates.
--      Different users can still report the same target — that signal is
--      exactly what the admin queue sorts by.
--   2. Report insert policy tightened: reason must be a short category
--      slug (the app sends e.g. 'asked_for_fee'), details capped at
--      2000 characters. Existing 0001 policies already restrict reads to
--      reporter-or-admin and updates to admins.
--   3. close_expired_placements(): flips approved placements whose
--      deadline has passed to 'closed'. Public pages already hide expired
--      listings (deadline filter + RLS); this makes the stored status
--      truthful for company/admin dashboards. Scheduled daily via
--      pg_cron when the extension is available; if pg_cron cannot be
--      created from SQL, enable it in the dashboard
--      (Database → Extensions → pg_cron) and re-run this file — the
--      schedule block below is guarded and idempotent.
--   4. Runs the auto-close once immediately, so any already-expired
--      approved placement is closed as soon as this migration lands.

-- ---------------------------------------------------------------------------
-- 1. One open/reviewing report per reporter per target
-- ---------------------------------------------------------------------------

create unique index if not exists reports_one_open_per_reporter_target
  on public.reports (reporter_id, target_type, target_id)
  where status in ('open', 'reviewing');

-- ---------------------------------------------------------------------------
-- 2. Tighten the report insert policy (replace the 0001 policy)
-- ---------------------------------------------------------------------------

drop policy if exists "reports: authenticated users report" on public.reports;
create policy "reports: authenticated users report"
  on public.reports for insert
  with check (
    reporter_id = auth.uid()
    and char_length(reason) between 3 and 60
    and (details is null or char_length(details) <= 2000)
    and status = 'open'
  );

-- ---------------------------------------------------------------------------
-- 3. Deadline auto-close
-- ---------------------------------------------------------------------------

create or replace function public.close_expired_placements()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  closed_count integer;
begin
  -- Callable by the pg_cron job (no auth context) and by admins manually
  -- (e.g. supabase.rpc('close_expired_placements')). Regular users cannot
  -- trigger it.
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can close expired placements manually.';
  end if;

  update public.placements
  set status = 'closed'
  where status = 'approved'
    and deadline < current_date;

  get diagnostics closed_count = row_count;
  return closed_count;
end;
$$;

revoke execute on function public.close_expired_placements() from public;
revoke execute on function public.close_expired_placements() from anon;
grant execute on function public.close_expired_placements() to authenticated;

-- Schedule daily at 00:15 UTC (01:15 WAT) via pg_cron when available.
-- Guarded: if the extension cannot be created here, the migration still
-- succeeds and the function above can be run manually / re-scheduled after
-- enabling pg_cron in the dashboard.
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron could not be created from SQL (%). Enable it via Database → Extensions, then re-run 0005.', sqlerrm;
  end;

  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'close-expired-placements') then
      perform cron.unschedule('close-expired-placements');
    end if;
    perform cron.schedule(
      'close-expired-placements',
      '15 0 * * *',
      'select public.close_expired_placements()'
    );
    raise notice 'Scheduled close-expired-placements daily at 00:15 UTC.';
  else
    raise notice 'pg_cron not available — deadline auto-close is NOT scheduled. Public pages still hide expired listings; run select public.close_expired_placements(); manually or enable pg_cron and re-run this file.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Close anything already expired, right now
-- ---------------------------------------------------------------------------

select public.close_expired_placements() as placements_closed_now;

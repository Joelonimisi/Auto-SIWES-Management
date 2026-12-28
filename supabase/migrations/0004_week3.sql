-- Auto-SIWES-Management — Week 3: student applications, documents, notifications.
--
-- Why this migration is required before Week 3 flows are used live:
--   1. storage.objects only lets the owning student read document files, so a
--      company could see that a CV was attached but could not mint a signed
--      URL for it. Companies/admins may now read files attached to
--      applications for placements they own (and nothing else).
--   2. notifications has no INSERT policy (by design in 0001: server-side
--      only, and there is no service-role key in this app). Security-definer
--      triggers now create the timeline event + notification atomically with
--      every application insert/status change, so neither can be forgotten
--      or forged by a client.
--   3. Sample (fictional seed) listings must never receive applications,
--      even from a hand-crafted API call that bypasses the UI block.
--   4. A document attached to an application is part of that application's
--      record; deleting it would cascade-delete the attachment snapshot.
--   5. Application status transitions are constrained: companies move an
--      application forward through review (never back to 'applied', never
--      to 'withdrawn'), terminal states are final, and the cover note is
--      immutable after submission.
--
-- Run once in the Supabase SQL editor (after 0001 + 0002 + 0003).
-- Safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. Storage: companies read documents attached to their applications.
-- ---------------------------------------------------------------------------

drop policy if exists "student-documents: company reads submitted files" on storage.objects;
create policy "student-documents: company reads submitted files"
  on storage.objects for select
  using (
    bucket_id = 'student-documents'
    and (
      public.is_admin()
      or exists (
        select 1
        from public.documents d
        join public.application_documents ad on ad.document_id = d.id
        join public.applications a on a.id = ad.application_id
        where d.storage_path = storage.objects.name
          and public.owns_placement(a.placement_id)
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Application guards: no sample listings, sane status transitions.
-- ---------------------------------------------------------------------------

create or replace function public.guard_application_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  placement_description text;
begin
  select description into placement_description
  from public.placements where id = new.placement_id;
  if placement_description is not null
     and placement_description like 'Sample listing.%' then
    raise exception 'Sample listings are fictional and cannot receive applications.';
  end if;
  return new;
end;
$$;

drop trigger if exists applications_guard_insert on public.applications;
create trigger applications_guard_insert
  before insert on public.applications
  for each row execute function public.guard_application_insert();

-- Replaces the 0001 version with transition rules added.
create or replace function public.guard_application_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.placement_id is distinct from old.placement_id
     or new.student_id is distinct from old.student_id then
    raise exception 'An application cannot be moved to another placement or student.';
  end if;

  if new.cover_note is distinct from old.cover_note then
    raise exception 'The cover note cannot be changed after submission.';
  end if;

  if new.status is distinct from old.status then
    if old.status in ('accepted', 'rejected', 'withdrawn') then
      raise exception 'This application is closed (%) and cannot change status.', old.status;
    end if;

    if auth.uid() = old.student_id then
      if new.status <> 'withdrawn' then
        raise exception 'Students can only withdraw an application.';
      end if;
    elsif public.owns_placement(old.placement_id) then
      if new.status in ('applied', 'withdrawn') then
        raise exception 'Companies cannot move an application back to applied or withdraw it.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Documents attached to an application cannot be deleted.
-- ---------------------------------------------------------------------------

create or replace function public.guard_document_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.application_documents
    where document_id = old.id
  ) then
    raise exception 'This document is attached to an application and cannot be deleted. Upload a replacement instead.';
  end if;
  return old;
end;
$$;

drop trigger if exists documents_guard_delete on public.documents;
create trigger documents_guard_delete
  before delete on public.documents
  for each row execute function public.guard_document_delete();

-- ---------------------------------------------------------------------------
-- 4. Timeline events + notifications, created by trigger.
--    Payload carries ready-to-render title/message/href for the in-app list.
-- ---------------------------------------------------------------------------

create or replace function public.notify_application_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  placement_title text;
  placement_company_id uuid;
  company_name text;
  student_name text;
  status_label text;
begin
  select p.title, p.company_id, c.name
    into placement_title, placement_company_id, company_name
  from public.placements p
  join public.companies c on c.id = p.company_id
  where p.id = new.placement_id;

  select full_name into student_name
  from public.profiles where id = new.student_id;

  status_label := case new.status
    when 'applied' then 'Applied'
    when 'under_review' then 'Under review'
    when 'shortlisted' then 'Shortlisted'
    when 'interview' then 'Interview'
    when 'accepted' then 'Accepted'
    when 'rejected' then 'Rejected'
    when 'withdrawn' then 'Withdrawn'
    else new.status::text
  end;

  if tg_op = 'INSERT' then
    insert into public.application_events
      (application_id, from_status, to_status, note, actor_id)
    values (new.id, null, new.status, null, auth.uid());

    -- Notify every member of the company that owns the placement.
    insert into public.notifications (profile_id, type, payload)
    select cm.profile_id, 'application_submitted', jsonb_build_object(
      'application_id', new.id,
      'placement_id', new.placement_id,
      'status', new.status,
      'title', 'New application received',
      'message', coalesce(student_name, 'A student') || ' applied for ' ||
                 coalesce(placement_title, 'your placement') || '.',
      'href', '/company/placements/' || new.placement_id || '/applicants'
    )
    from public.company_members cm
    where cm.company_id = placement_company_id;
  else
    insert into public.application_events
      (application_id, from_status, to_status, note, actor_id)
    values (
      new.id, old.status, new.status,
      null,
      auth.uid()
    );

    if auth.uid() is distinct from new.student_id then
      -- Company/admin moved it: tell the student.
      insert into public.notifications (profile_id, type, payload)
      values (new.student_id, 'application_status', jsonb_build_object(
        'application_id', new.id,
        'placement_id', new.placement_id,
        'status', new.status,
        'title', 'Application update: ' || status_label,
        'message', coalesce(company_name, 'The organisation') ||
                   ' moved your application for ' ||
                   coalesce(placement_title, 'a placement') ||
                   ' to ' || status_label || '.',
        'href', '/dashboard/applications'
      ));
    else
      -- Student withdrew: tell the company.
      insert into public.notifications (profile_id, type, payload)
      select cm.profile_id, 'application_withdrawn', jsonb_build_object(
        'application_id', new.id,
        'placement_id', new.placement_id,
        'status', new.status,
        'title', 'Application withdrawn',
        'message', coalesce(student_name, 'A student') || ' withdrew their application for ' ||
                   coalesce(placement_title, 'your placement') || '.',
        'href', '/company/placements/' || new.placement_id || '/applicants'
      )
      from public.company_members cm
      where cm.company_id = placement_company_id;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists applications_notify_insert on public.applications;
create trigger applications_notify_insert
  after insert on public.applications
  for each row execute function public.notify_application_change();

drop trigger if exists applications_notify_update on public.applications;
create trigger applications_notify_update
  after update of status on public.applications
  for each row
  when (old.status is distinct from new.status)
  execute function public.notify_application_change();

-- The actor who caused a status change may annotate the timeline event the
-- trigger just wrote (e.g. interview details). Only the note may change.
drop policy if exists "application_events: actor annotates own event" on public.application_events;
create policy "application_events: actor annotates own event"
  on public.application_events for update
  using (actor_id = auth.uid() or public.is_admin())
  with check (actor_id = auth.uid() or public.is_admin());

create or replace function public.guard_application_event_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if new.application_id is distinct from old.application_id
     or new.from_status is distinct from old.from_status
     or new.to_status is distinct from old.to_status
     or new.actor_id is distinct from old.actor_id then
    raise exception 'Only the note on a timeline event can be changed.';
  end if;
  return new;
end;
$$;

drop trigger if exists application_events_guard_update on public.application_events;
create trigger application_events_guard_update
  before update on public.application_events
  for each row execute function public.guard_application_event_update();

-- ---------------------------------------------------------------------------
-- 5. Fix RLS infinite recursion between documents and application_documents
--    (caught by embedded-Postgres policy tests): the 0001
--    application_documents INSERT policy joins documents, whose SELECT
--    policy joins application_documents back — Postgres raises 42P17 when a
--    student attaches a document. Security-definer helpers break the cycle
--    (same pattern as is_admin/owns_placement in 0001).
-- ---------------------------------------------------------------------------

create or replace function public.owns_document(target_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents
    where id = target_document_id and student_id = auth.uid()
  );
$$;

create or replace function public.application_student_id(target_application_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select student_id from public.applications where id = target_application_id;
$$;

create or replace function public.can_read_application(target_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.applications a
    where a.id = target_application_id
      and (
        a.student_id = auth.uid()
        or public.owns_placement(a.placement_id)
        or public.is_admin()
      )
  );
$$;

create or replace function public.document_attached_to_own_placement(target_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.application_documents ad
    join public.applications a on a.id = ad.application_id
    where ad.document_id = target_document_id
      and public.owns_placement(a.placement_id)
  );
$$;

drop policy if exists "documents: student reads own, companies read submitted, admin reads all" on public.documents;
create policy "documents: student reads own, companies read submitted, admin reads all"
  on public.documents for select
  using (
    student_id = auth.uid()
    or public.is_admin()
    or public.document_attached_to_own_placement(id)
  );

drop policy if exists "application_documents: involved student/company or admin read" on public.application_documents;
create policy "application_documents: involved student/company or admin read"
  on public.application_documents for select
  using (public.can_read_application(application_id));

drop policy if exists "application_documents: student attaches own documents" on public.application_documents;
create policy "application_documents: student attaches own documents"
  on public.application_documents for insert
  with check (
    public.application_student_id(application_id) = auth.uid()
    and public.owns_document(document_id)
  );

-- Storage policy from section 1 joins documents/application_documents;
-- rewrite it through the definer helper for the same reason.
drop policy if exists "student-documents: company reads submitted files" on storage.objects;
create policy "student-documents: company reads submitted files"
  on storage.objects for select
  using (
    bucket_id = 'student-documents'
    and (
      public.is_admin()
      or exists (
        select 1 from public.documents d
        where d.storage_path = storage.objects.name
          and public.document_attached_to_own_placement(d.id)
      )
    )
  );

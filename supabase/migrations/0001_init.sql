-- Auto-SIWES-Management — initial schema (Week 1)
-- Implements the data model in MVP_PLAN.md.
--
-- Run in the Supabase SQL editor, or via the Supabase CLI:
--   supabase db push
-- Then optionally run supabase/seed.sql for sample data.
--
-- Access model (RLS):
--   * Public (anon) sees only approved, unexpired placements from verified
--     companies, plus those companies' public details.
--   * Students see and manage only their own profile, documents,
--     applications, saved placements, and notifications.
--   * Company members see their own company/placements and the applicants
--     (profile + submitted documents) for their placements.
--   * Admins see and manage everything.
--   * The service-role key bypasses RLS and must only be used server-side.

-- gen_random_uuid() is built into Postgres 13+, so no extensions are needed.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('student', 'company', 'admin');
create type public.verification_status as enum ('pending', 'verified', 'rejected', 'suspended');
create type public.placement_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'closed');
create type public.stipend_type as enum ('paid', 'unpaid', 'negotiable');
create type public.work_mode as enum ('onsite', 'hybrid', 'remote');
create type public.application_status as enum (
  'applied', 'under_review', 'shortlisted', 'interview',
  'accepted', 'rejected', 'withdrawn'
);
create type public.document_type as enum (
  'cv', 'placement_letter', 'transcript', 'passport_photo', 'other'
);
create type public.company_member_role as enum ('owner', 'member');
create type public.report_target_type as enum ('placement', 'company');
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'student',
  full_name text not null,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.student_profiles (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  school text,
  course text,
  level text,
  skills text[] not null default '{}',
  preferred_states text[] not null default '{}',
  preferred_duration_months integer check (preferred_duration_months between 1 and 12),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  industry text,
  state text,
  city text,
  address text,
  website text,
  official_email text,
  cac_number text,
  verification_status public.verification_status not null default 'pending',
  verified_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_members (
  company_id uuid not null references public.companies (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  member_role public.company_member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (company_id, profile_id)
);

create table public.placements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  slug text not null unique,
  title text not null,
  department text,
  description text not null,
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  state text not null,
  city text not null,
  work_mode public.work_mode not null default 'onsite',
  slots integer not null default 1 check (slots > 0),
  duration_months integer not null default 6 check (duration_months between 1 and 12),
  start_window text,
  stipend_type public.stipend_type not null default 'unpaid',
  stipend_amount integer check (stipend_amount is null or stipend_amount >= 0),
  deadline date not null,
  status public.placement_status not null default 'draft',
  last_confirmed_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (stipend_type <> 'paid' or stipend_amount is not null)
);

create table public.placement_courses (
  placement_id uuid not null references public.placements (id) on delete cascade,
  course text not null,
  primary key (placement_id, course)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  doc_type public.document_type not null,
  -- Path inside the private 'student-documents' storage bucket,
  -- conventionally '<student_id>/<file>'.
  storage_path text not null unique,
  file_name text not null,
  uploaded_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  status public.application_status not null default 'applied',
  cover_note text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One application per student per placement, ever. Withdrawn applications
  -- keep the row so history is preserved.
  unique (placement_id, student_id)
);

create table public.application_documents (
  application_id uuid not null references public.applications (id) on delete cascade,
  document_id uuid not null references public.documents (id) on delete cascade,
  primary key (application_id, document_id)
);

create table public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  note text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.saved_placements (
  student_id uuid not null references public.profiles (id) on delete cascade,
  placement_id uuid not null references public.placements (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, placement_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target_type not null,
  target_id uuid not null,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index placements_status_deadline_idx on public.placements (status, deadline);
create index placements_company_idx on public.placements (company_id);
create index placements_state_idx on public.placements (state);
create index placement_courses_course_idx on public.placement_courses (course);
create index applications_student_idx on public.applications (student_id);
create index applications_placement_idx on public.applications (placement_id);
create index application_events_application_idx on public.application_events (application_id, created_at);
create index documents_student_idx on public.documents (student_id);
create index notifications_profile_idx on public.notifications (profile_id, created_at desc);
create index reports_status_idx on public.reports (status);
create index company_members_profile_idx on public.company_members (profile_id);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger student_profiles_set_updated_at before update on public.student_profiles
  for each row execute function public.set_updated_at();
create trigger companies_set_updated_at before update on public.companies
  for each row execute function public.set_updated_at();
create trigger placements_set_updated_at before update on public.placements
  for each row execute function public.set_updated_at();
create trigger applications_set_updated_at before update on public.applications
  for each row execute function public.set_updated_at();
create trigger reports_set_updated_at before update on public.reports
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS helper functions (security definer so policies do not recurse)
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_company_member(target_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.company_members
    where company_id = target_company_id and profile_id = auth.uid()
  );
$$;

-- True when the current user belongs to the company that owns a placement.
create or replace function public.owns_placement(target_placement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.placements p
    join public.company_members cm on cm.company_id = p.company_id
    where p.id = target_placement_id and cm.profile_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Guard triggers: rules RLS policies alone cannot express.
-- auth.uid() is null for the service role / SQL editor, which bypasses guards.
-- ---------------------------------------------------------------------------

-- Nobody promotes themselves to admin or changes their own role.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' and new.role = 'admin' then
      raise exception 'Admin accounts are created by an existing admin only.';
    end if;
    if tg_op = 'UPDATE' and new.role is distinct from old.role then
      raise exception 'You cannot change your own role.';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
  before insert or update on public.profiles
  for each row execute function public.guard_profile_role();

-- Only admins verify companies.
create or replace function public.guard_company_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' and new.verification_status <> 'pending' then
      raise exception 'New companies start as pending verification.';
    end if;
    if tg_op = 'UPDATE'
       and (new.verification_status is distinct from old.verification_status
            or new.verified_at is distinct from old.verified_at) then
      raise exception 'Only an admin can change verification status.';
    end if;
  end if;
  return new;
end;
$$;

create trigger companies_guard_verification
  before insert or update on public.companies
  for each row execute function public.guard_company_verification();

-- Only admins approve/reject placements, and only for verified companies.
create or replace function public.guard_placement_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  company_verified boolean;
begin
  if new.status = 'approved' then
    select verification_status = 'verified' into company_verified
    from public.companies where id = new.company_id;
    if not coalesce(company_verified, false) then
      raise exception 'A placement can only be approved for a verified company.';
    end if;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    if new.status in ('approved', 'rejected')
       and (tg_op = 'INSERT' or new.status is distinct from old.status) then
      raise exception 'Only an admin can approve or reject a placement.';
    end if;
  end if;
  return new;
end;
$$;

create trigger placements_guard_status
  before insert or update on public.placements
  for each row execute function public.guard_placement_status();

-- Students may only withdraw their own application; companies move it through
-- the review pipeline; nobody edits someone else's application.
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

  if auth.uid() = old.student_id
     and new.status is distinct from old.status
     and new.status <> 'withdrawn' then
    raise exception 'Students can only withdraw an application.';
  end if;

  return new;
end;
$$;

create trigger applications_guard_update
  before update on public.applications
  for each row execute function public.guard_application_update();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.student_profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.placements enable row level security;
alter table public.placement_courses enable row level security;
alter table public.documents enable row level security;
alter table public.applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.application_events enable row level security;
alter table public.saved_placements enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.admin_audit_log enable row level security;

-- profiles -------------------------------------------------------------------
create policy "profiles: read own, applicants of own placements, or admin"
  on public.profiles for select
  using (
    id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.applications a
      where a.student_id = profiles.id
        and public.owns_placement(a.placement_id)
    )
  );

create policy "profiles: insert own"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "profiles: update own or admin"
  on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- student_profiles -----------------------------------------------------------
create policy "student_profiles: read own, applicants of own placements, or admin"
  on public.student_profiles for select
  using (
    profile_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.applications a
      where a.student_id = student_profiles.profile_id
        and public.owns_placement(a.placement_id)
    )
  );

create policy "student_profiles: insert own"
  on public.student_profiles for insert
  with check (profile_id = auth.uid());

create policy "student_profiles: update own or admin"
  on public.student_profiles for update
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());

-- companies ------------------------------------------------------------------
create policy "companies: public reads verified, members and admin read own/all"
  on public.companies for select
  using (
    verification_status = 'verified'
    or public.is_company_member(id)
    or public.is_admin()
  );

create policy "companies: authenticated users register a company"
  on public.companies for insert
  with check (auth.uid() is not null and created_by = auth.uid());

create policy "companies: members or admin update"
  on public.companies for update
  using (public.is_company_member(id) or public.is_admin())
  with check (public.is_company_member(id) or public.is_admin());

create policy "companies: admin deletes"
  on public.companies for delete
  using (public.is_admin());

-- company_members ------------------------------------------------------------
create policy "company_members: members and admin read"
  on public.company_members for select
  using (public.is_company_member(company_id) or public.is_admin());

-- The user who created a company may add themselves as its first member;
-- after that, only owners/admins manage membership.
create policy "company_members: creator joins own new company, owners/admin manage"
  on public.company_members for insert
  with check (
    public.is_admin()
    or (
      profile_id = auth.uid()
      and exists (
        select 1 from public.companies c
        where c.id = company_id and c.created_by = auth.uid()
      )
    )
    or exists (
      select 1 from public.company_members cm
      where cm.company_id = company_members.company_id
        and cm.profile_id = auth.uid()
        and cm.member_role = 'owner'
    )
  );

create policy "company_members: owners or admin remove"
  on public.company_members for delete
  using (
    public.is_admin()
    or exists (
      select 1 from public.company_members cm
      where cm.company_id = company_members.company_id
        and cm.profile_id = auth.uid()
        and cm.member_role = 'owner'
    )
  );

-- placements -----------------------------------------------------------------
create policy "placements: public reads approved unexpired from verified companies"
  on public.placements for select
  using (
    (
      status = 'approved'
      and deadline >= current_date
      and exists (
        select 1 from public.companies c
        where c.id = placements.company_id
          and c.verification_status = 'verified'
      )
    )
    or public.is_company_member(company_id)
    or public.is_admin()
  );

create policy "placements: company members create for own company"
  on public.placements for insert
  with check (public.is_company_member(company_id) or public.is_admin());

create policy "placements: company members or admin update"
  on public.placements for update
  using (public.is_company_member(company_id) or public.is_admin())
  with check (public.is_company_member(company_id) or public.is_admin());

create policy "placements: company members or admin delete"
  on public.placements for delete
  using (public.is_company_member(company_id) or public.is_admin());

-- placement_courses ----------------------------------------------------------
create policy "placement_courses: readable when the placement is readable"
  on public.placement_courses for select
  using (
    exists (
      select 1 from public.placements p
      where p.id = placement_courses.placement_id
        and (
          (
            p.status = 'approved'
            and p.deadline >= current_date
            and exists (
              select 1 from public.companies c
              where c.id = p.company_id and c.verification_status = 'verified'
            )
          )
          or public.is_company_member(p.company_id)
          or public.is_admin()
        )
    )
  );

create policy "placement_courses: company members or admin manage"
  on public.placement_courses for all
  using (public.owns_placement(placement_id) or public.is_admin())
  with check (public.owns_placement(placement_id) or public.is_admin());

-- documents ------------------------------------------------------------------
create policy "documents: student reads own, companies read submitted, admin reads all"
  on public.documents for select
  using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.application_documents ad
      join public.applications a on a.id = ad.application_id
      where ad.document_id = documents.id
        and public.owns_placement(a.placement_id)
    )
  );

create policy "documents: student inserts own"
  on public.documents for insert
  with check (student_id = auth.uid());

create policy "documents: student updates own"
  on public.documents for update
  using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or public.is_admin());

create policy "documents: student deletes own"
  on public.documents for delete
  using (student_id = auth.uid() or public.is_admin());

-- applications ---------------------------------------------------------------
create policy "applications: student, owning company, or admin read"
  on public.applications for select
  using (
    student_id = auth.uid()
    or public.owns_placement(placement_id)
    or public.is_admin()
  );

-- Students apply only to approved, unexpired placements.
create policy "applications: student applies to open placements"
  on public.applications for insert
  with check (
    student_id = auth.uid()
    and status = 'applied'
    and exists (
      select 1 from public.placements p
      join public.companies c on c.id = p.company_id
      where p.id = applications.placement_id
        and p.status = 'approved'
        and p.deadline >= current_date
        and c.verification_status = 'verified'
    )
  );

create policy "applications: student withdraws, company reviews, admin manages"
  on public.applications for update
  using (
    student_id = auth.uid()
    or public.owns_placement(placement_id)
    or public.is_admin()
  )
  with check (
    student_id = auth.uid()
    or public.owns_placement(placement_id)
    or public.is_admin()
  );

create policy "applications: admin deletes"
  on public.applications for delete
  using (public.is_admin());

-- application_documents ------------------------------------------------------
create policy "application_documents: involved student/company or admin read"
  on public.application_documents for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.applications a
      where a.id = application_documents.application_id
        and (a.student_id = auth.uid() or public.owns_placement(a.placement_id))
    )
  );

create policy "application_documents: student attaches own documents"
  on public.application_documents for insert
  with check (
    exists (
      select 1 from public.applications a
      join public.documents d on d.id = application_documents.document_id
      where a.id = application_documents.application_id
        and a.student_id = auth.uid()
        and d.student_id = auth.uid()
    )
  );

-- application_events ---------------------------------------------------------
create policy "application_events: involved student/company or admin read"
  on public.application_events for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.applications a
      where a.id = application_events.application_id
        and (a.student_id = auth.uid() or public.owns_placement(a.placement_id))
    )
  );

create policy "application_events: involved actors append"
  on public.application_events for insert
  with check (
    actor_id = auth.uid()
    and (
      public.is_admin()
      or exists (
        select 1 from public.applications a
        where a.id = application_events.application_id
          and (a.student_id = auth.uid() or public.owns_placement(a.placement_id))
      )
    )
  );

-- saved_placements -----------------------------------------------------------
create policy "saved_placements: student manages own"
  on public.saved_placements for all
  using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or public.is_admin());

-- notifications --------------------------------------------------------------
-- Inserts happen server-side with the service-role key (bypasses RLS);
-- users only read and mark their own as read.
create policy "notifications: read own"
  on public.notifications for select
  using (profile_id = auth.uid() or public.is_admin());

create policy "notifications: mark own read"
  on public.notifications for update
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());

-- reports --------------------------------------------------------------------
create policy "reports: reporter or admin read"
  on public.reports for select
  using (reporter_id = auth.uid() or public.is_admin());

create policy "reports: authenticated users report"
  on public.reports for insert
  with check (reporter_id = auth.uid());

create policy "reports: admin updates"
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());

-- admin_audit_log ------------------------------------------------------------
create policy "admin_audit_log: admin only"
  on public.admin_audit_log for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage: private bucket for student documents.
-- Files live at '<student_id>/<file>'; only the owner can read/write directly.
-- Companies view submitted documents through short-lived signed URLs minted
-- server-side (service role) after checking the application — never by
-- opening the bucket up.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('student-documents', 'student-documents', false)
on conflict (id) do nothing;

create policy "student-documents: owner reads own files"
  on storage.objects for select
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "student-documents: owner uploads own files"
  on storage.objects for insert
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "student-documents: owner updates own files"
  on storage.objects for update
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "student-documents: owner deletes own files"
  on storage.objects for delete
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Auto-SIWES-Management — Week 2 fix: company creator can read own company.
--
-- Why: company onboarding inserts a pending company, then inserts the
-- creator's company_members row. The company_members INSERT policy checks
--   exists (select 1 from companies where id = company_id and created_by = auth.uid())
-- but that subquery runs under the companies SELECT policy
-- (verified / member / admin). A brand-new pending company is none of
-- those for its creator yet, so the subquery sees nothing and the
-- membership insert is rejected by RLS — onboarding could never complete.
-- (Caught by embedded-Postgres policy tests before Week 2 shipped.)
--
-- Fix: creators can always read companies they created, whatever the
-- verification status. This does not widen public access: anon and other
-- users still only see verified companies.
--
-- Run once in the Supabase SQL editor (after 0001 + 0002). Safe to re-run.

drop policy if exists "companies: creator reads own" on public.companies;
create policy "companies: creator reads own"
  on public.companies for select
  using (created_by = auth.uid());

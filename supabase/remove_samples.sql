-- Auto-SIWES-Management — remove the fictional sample data before launch
--
-- ⚠️  DO NOT RUN until you are ready to remove the samples (see LAUNCH.md).
-- This deletes the 8 seed companies and their 8 seed placements created by
-- supabase/seed.sql, identified by their fixed seed UUIDs — nothing else.
-- Real companies/placements (random UUIDs) are untouched.
--
-- Cascades: placement_courses, saved_placements, applications (+ events and
-- document links) attached to sample placements are deleted with them.
-- Reports pointing at sample targets are deleted explicitly first (the
-- reports table has no FK to placements/companies). Student documents in
-- Storage are NOT touched.
--
-- Run in the Supabase SQL editor. Safe to re-run (second run deletes 0 rows).
-- After running: the public site shows only real listings, and the sample
-- banner/labelling switches itself off. Also delete lib/seed-data.ts usage
-- only if you no longer want the offline fallback (see LAUNCH.md).

begin;

-- Preview: what is about to be deleted (check these are only samples).
select 'sample companies' as kind, count(*) as rows
from public.companies
where id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005',
  '10000000-0000-4000-8000-000000000006',
  '10000000-0000-4000-8000-000000000007',
  '10000000-0000-4000-8000-000000000008'
)
union all
select 'sample placements', count(*)
from public.placements
where id in (
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000004',
  '20000000-0000-4000-8000-000000000005',
  '20000000-0000-4000-8000-000000000006',
  '20000000-0000-4000-8000-000000000007',
  '20000000-0000-4000-8000-000000000008'
);

-- Reports against sample targets (no FK, so delete explicitly).
delete from public.reports
where target_id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005',
  '10000000-0000-4000-8000-000000000006',
  '10000000-0000-4000-8000-000000000007',
  '10000000-0000-4000-8000-000000000008',
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000004',
  '20000000-0000-4000-8000-000000000005',
  '20000000-0000-4000-8000-000000000006',
  '20000000-0000-4000-8000-000000000007',
  '20000000-0000-4000-8000-000000000008'
);

-- Placements first (cascades courses/saved/applications), then companies
-- (cascades any remaining placements and company_members).
delete from public.placements
where id in (
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000004',
  '20000000-0000-4000-8000-000000000005',
  '20000000-0000-4000-8000-000000000006',
  '20000000-0000-4000-8000-000000000007',
  '20000000-0000-4000-8000-000000000008'
);

delete from public.companies
where id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005',
  '10000000-0000-4000-8000-000000000006',
  '10000000-0000-4000-8000-000000000007',
  '10000000-0000-4000-8000-000000000008'
);

-- Verify: both counts should be 0, and no "Sample listing." rows remain.
select
  (select count(*) from public.companies
    where slug in (
      'lokoja-digital-works', 'confluence-health-systems',
      'steelworks-fabrication', 'abuja-cloud-partners',
      'kaduna-agro-processing', 'lagos-finserve-technologies',
      'niger-basin-water-services', 'port-harcourt-marine-logistics'
    )) as sample_companies_left,
  (select count(*) from public.placements
    where description like 'Sample listing.%') as sample_placements_left;

commit;

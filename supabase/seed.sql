-- Auto-SIWES-Management — SAMPLE seed data (Week 1)
--
-- Fictional companies/placements mirroring lib/seed-data.ts so the database
-- and the UI show the same examples. Run AFTER 0001_init.sql, in the Supabase
-- SQL editor or with `supabase db seed`. Safe to re-run (on conflict do nothing).
--
-- IMPORTANT: delete these rows before real launch. They are samples, not
-- live placements, and must never be presented to students as real.

insert into public.companies
  (id, name, slug, industry, state, city, address, verification_status, verified_at)
values
  ('10000000-0000-4000-8000-000000000001', 'Lokoja Digital Works', 'lokoja-digital-works', 'Software & IT services', 'Kogi', 'Lokoja', 'Sample address, Lokoja', 'verified', '2026-12-20T00:00:00Z'),
  ('10000000-0000-4000-8000-000000000002', 'Confluence Health Systems', 'confluence-health-systems', 'Healthcare technology', 'Kogi', 'Lokoja', 'Sample address, Lokoja', 'verified', '2026-12-20T00:00:00Z'),
  ('10000000-0000-4000-8000-000000000003', 'SteelWorks Fabrication Ltd', 'steelworks-fabrication', 'Manufacturing & steel', 'Kogi', 'Ajaokuta', 'Sample address, Ajaokuta', 'verified', '2026-12-21T00:00:00Z'),
  ('10000000-0000-4000-8000-000000000004', 'Abuja Cloud Partners', 'abuja-cloud-partners', 'Cloud & infrastructure', 'FCT', 'Abuja', 'Sample address, Abuja', 'verified', '2026-12-21T00:00:00Z'),
  ('10000000-0000-4000-8000-000000000005', 'Kaduna Agro Processing Co.', 'kaduna-agro-processing', 'Agriculture & food processing', 'Kaduna', 'Kaduna', 'Sample address, Kaduna', 'pending', null),
  ('10000000-0000-4000-8000-000000000006', 'Lagos FinServe Technologies', 'lagos-finserve-technologies', 'Financial technology', 'Lagos', 'Lagos', 'Sample address, Lagos', 'verified', '2026-12-22T00:00:00Z'),
  ('10000000-0000-4000-8000-000000000007', 'Niger Basin Water Services', 'niger-basin-water-services', 'Water & utilities', 'Niger', 'Minna', 'Sample address, Minna', 'pending', null),
  ('10000000-0000-4000-8000-000000000008', 'Port Harcourt Marine Logistics', 'port-harcourt-marine-logistics', 'Shipping & logistics', 'Rivers', 'Port Harcourt', 'Sample address, Port Harcourt', 'verified', '2026-12-22T00:00:00Z')
on conflict (id) do nothing;

insert into public.placements
  (id, company_id, slug, title, department, description, responsibilities, requirements,
   state, city, work_mode, slots, duration_months, start_window,
   stipend_type, stipend_amount, deadline, status, last_confirmed_at)
values
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'software-development-intern-lokoja-digital-works',
    'Software Development Intern (SIWES)', 'Engineering',
    'Sample listing. Join a small product team building web tools for local businesses. You will pair with a senior developer, ship small features, and learn code review and Git workflow on real projects.',
    array['Build and fix features in a React/TypeScript codebase', 'Write basic tests and documentation for your changes', 'Join daily stand-ups and weekly demos'],
    array['300-level or above in Computer Science or a related course', 'Basic JavaScript; React experience is an advantage', 'A laptop you can work from daily'],
    'Kogi', 'Lokoja', 'onsite', 4, 6, 'Feb – Mar 2027',
    'paid', 50000, '2027-02-15', 'approved', '2026-12-27'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    'it-support-intern-confluence-health-systems',
    'IT Support Intern (SIWES)', 'Information Technology',
    'Sample listing. Support hospital staff with systems, networks, and records software. Good fit if you want hands-on infrastructure and support experience in a structured environment.',
    array['First-line support for staff workstations and printers', 'Help maintain the local network and user accounts', 'Log and track support tickets to resolution'],
    array['Computer Science, Information Systems, or related course', 'Basic networking knowledge (TCP/IP, Wi-Fi troubleshooting)', 'Good communication with non-technical staff'],
    'Kogi', 'Lokoja', 'onsite', 3, 6, 'Feb – Apr 2027',
    'paid', 30000, '2027-02-28', 'approved', '2026-12-27'
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000003',
    'mechanical-engineering-intern-steelworks-fabrication',
    'Mechanical Engineering Intern (SIWES)', 'Plant Maintenance',
    'Sample listing. Rotate through fabrication, machining, and plant maintenance teams. You will work under licensed engineers and keep a weekly activity log for your school report.',
    array['Assist with preventive maintenance schedules', 'Read and update technical drawings', 'Observe safety procedures in the workshop and plant'],
    array['Mechanical or Mechatronics Engineering, 300-level or above', 'Workshop practice experience from school', 'Willing to work on-site in Ajaokuta'],
    'Kogi', 'Ajaokuta', 'onsite', 6, 6, 'Mar 2027',
    'paid', 40000, '2027-03-10', 'approved', '2026-12-26'
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000004',
    'cloud-support-intern-abuja-cloud-partners',
    'Cloud Support Intern (SIWES)', 'Infrastructure',
    'Sample listing. Learn how production systems are run: Linux servers, monitoring, backups, and incident response, with a mentor reviewing your work weekly.',
    array['Monitor dashboards and escalate alerts', 'Help with Linux server administration tasks', 'Document runbooks for common issues'],
    array['Computer Science or Computer Engineering', 'Comfortable with the Linux command line', 'Basic understanding of networking and DNS'],
    'FCT', 'Abuja', 'hybrid', 2, 6, 'Feb 2027',
    'paid', 80000, '2027-01-31', 'approved', '2026-12-27'
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000000000005',
    'quality-control-intern-kaduna-agro-processing',
    'Quality Control Intern (SIWES)', 'Quality Assurance',
    'Sample listing. Work in the QA laboratory testing raw materials and finished products against food-safety standards. Note: this organisation is still completing verification.',
    array['Run routine laboratory tests and record results', 'Check production lines against quality checklists', 'Help prepare samples for external audits'],
    array['Food Science, Chemical Engineering, or Biochemistry', 'Careful record-keeping', 'Willing to work on-site in Kaduna'],
    'Kaduna', 'Kaduna', 'onsite', 5, 6, 'Mar – Apr 2027',
    'unpaid', null, '2027-03-20', 'pending_review', '2026-12-24'
  ),
  (
    '20000000-0000-4000-8000-000000000006',
    '10000000-0000-4000-8000-000000000006',
    'data-analyst-intern-lagos-finserve-technologies',
    'Data Analyst Intern (SIWES)', 'Data',
    'Sample listing. Work with transaction data: clean datasets, build dashboards, and answer product questions with SQL and spreadsheets alongside the analytics team.',
    array['Write SQL queries for weekly reports', 'Clean and validate datasets', 'Build and maintain dashboards'],
    array['Computer Science, Statistics, Mathematics, or related course', 'Basic SQL and spreadsheet skills', 'Python (pandas) is an advantage'],
    'Lagos', 'Lagos', 'hybrid', 3, 6, 'Feb – Mar 2027',
    'paid', 100000, '2027-02-10', 'approved', '2026-12-27'
  ),
  (
    '20000000-0000-4000-8000-000000000007',
    '10000000-0000-4000-8000-000000000007',
    'civil-engineering-intern-niger-basin-water-services',
    'Civil Engineering Intern (SIWES)', 'Water Infrastructure',
    'Sample listing. Support site supervision and surveying for water-supply projects around Minna. Note: this organisation is still completing verification.',
    array['Assist with site measurements and surveys', 'Help prepare progress reports and drawings', 'Observe quality checks on materials'],
    array['Civil Engineering or Water Resources Engineering', 'Basic AutoCAD skills', 'Willing to travel to project sites'],
    'Niger', 'Minna', 'onsite', 4, 6, 'Apr 2027',
    'paid', 25000, '2027-03-31', 'pending_review', '2026-12-23'
  ),
  (
    '20000000-0000-4000-8000-000000000008',
    '10000000-0000-4000-8000-000000000008',
    'electrical-engineering-intern-port-harcourt-marine-logistics',
    'Electrical Engineering Intern (SIWES)', 'Marine Operations',
    'Sample listing. Assist the electrical team maintaining vessel and terminal equipment, with strict safety supervision and structured weekly learning goals.',
    array['Assist with inspection and maintenance of electrical systems', 'Keep equipment logs up to date', 'Follow lock-out/tag-out safety procedures'],
    array['Electrical or Marine Engineering, 300-level or above', 'Basic circuit analysis and measurement skills', 'Medically fit for terminal work'],
    'Rivers', 'Port Harcourt', 'onsite', 2, 6, 'Mar 2027',
    'paid', 60000, '2027-02-20', 'approved', '2026-12-26'
  )
on conflict (id) do nothing;

insert into public.placement_courses (placement_id, course) values
  ('20000000-0000-4000-8000-000000000001', 'Computer Science'),
  ('20000000-0000-4000-8000-000000000001', 'Software Engineering'),
  ('20000000-0000-4000-8000-000000000001', 'Information Systems'),
  ('20000000-0000-4000-8000-000000000002', 'Computer Science'),
  ('20000000-0000-4000-8000-000000000002', 'Information Systems'),
  ('20000000-0000-4000-8000-000000000002', 'Computer Engineering'),
  ('20000000-0000-4000-8000-000000000003', 'Mechanical Engineering'),
  ('20000000-0000-4000-8000-000000000003', 'Mechatronics Engineering'),
  ('20000000-0000-4000-8000-000000000003', 'Electrical Engineering'),
  ('20000000-0000-4000-8000-000000000004', 'Computer Science'),
  ('20000000-0000-4000-8000-000000000004', 'Computer Engineering'),
  ('20000000-0000-4000-8000-000000000004', 'Software Engineering'),
  ('20000000-0000-4000-8000-000000000005', 'Food Science'),
  ('20000000-0000-4000-8000-000000000005', 'Chemical Engineering'),
  ('20000000-0000-4000-8000-000000000005', 'Biochemistry'),
  ('20000000-0000-4000-8000-000000000006', 'Computer Science'),
  ('20000000-0000-4000-8000-000000000006', 'Statistics'),
  ('20000000-0000-4000-8000-000000000006', 'Mathematics'),
  ('20000000-0000-4000-8000-000000000006', 'Data Science'),
  ('20000000-0000-4000-8000-000000000007', 'Civil Engineering'),
  ('20000000-0000-4000-8000-000000000007', 'Water Resources Engineering'),
  ('20000000-0000-4000-8000-000000000008', 'Electrical Engineering'),
  ('20000000-0000-4000-8000-000000000008', 'Marine Engineering'),
  ('20000000-0000-4000-8000-000000000008', 'Mechanical Engineering')
on conflict do nothing;

# Auto-SIWES-Management (SIWES Placements)

A placement platform for Nigerian students: find **verified** SIWES
placements, apply with your documents (CV + school placement letter), and
track your application from Applied to Accepted in one place — without
WhatsApp forwards, stale PDFs, or paying anybody for a slot.

**Hard rule: students never pay for placement through this platform.** Any
listing that demands money from a student gets reported and removed.

Launch wedge: Federal University Lokoja / Kogi State first, with real
verified listings, then widen Nigeria-wide. Full plan: [`MVP_PLAN.md`](./MVP_PLAN.md).

## Stack

- **Next.js (App Router) + TypeScript** — one codebase for public pages,
  student, company, and admin areas.
- **Tailwind CSS v4** — design system.
- **Supabase** — Postgres, Auth, private Storage for student documents,
  Row Level Security.
- **Vercel** — hosting. Live at https://auto-siwes-management.vercel.app
  (production auto-deploys from GitHub `main`).

## Status: Week 3 demand side built locally (2026-12-28) — not yet pushed/deployed

The live Supabase project (`auto-siwes-management`) is connected:
`0001_init.sql` and `seed.sql` were applied on 2026-12-28, and the public
pages read from the database through `lib/placements.ts` (anon/publishable
key, RLS applies). Verified live: 6 approved placements from 6 verified
companies are publicly visible; the 2 pending sample companies and their
placements are correctly hidden by RLS and their detail URLs 404.

Built:

- Landing page, placements list with working search/filter (state, course,
  stipend, verified-only, sorting), and placement detail pages — all backed
  by live Supabase data when `.env.local` is set, with an automatic fallback
  to the fictional seed data when env vars are absent or the fetch fails
  (the data source is logged server-side as `[placements] source=...`).
  Only approved, unexpired placements from verified companies ever render
  publicly, from either source.
- Login and signup pages with student/company role choice, wired to Supabase
  Auth. A `profiles` row is created on signup/login (`lib/profile.ts`) and
  by the `0002` database trigger (applied live 2026-12-28; Joel completed
  the live signup/login test and admin promotion).
- Student, company, and admin areas are real (Weeks 2–3, below).
- Full database schema with RLS: [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql),
  plus matching sample data in [`supabase/seed.sql`](./supabase/seed.sql).
- Supabase client helpers (`lib/supabase/`) that degrade gracefully when env
  vars are absent — the app builds and runs with no `.env` at all.


Week 2 (pushed, auto-deployed, and live-tested by Joel 2026-12-28 — "all working okay"):

- [x] Company onboarding: company-role users register their organisation
  (name, industry, state/city, address, website, official email, CAC),
  created as `pending` with the creator as owner; slug collisions retry
  with a suffix. Company dashboard shows verification status
  (pending/verified/rejected/suspended) and placements with statuses;
  profile editing covers non-verification fields only (guard trigger
  blocks self-verification).
- [x] Placement posting: create/edit with all schema fields, courses,
  draft vs submit-for-review, withdraw, close listing. Deadline required;
  no-fees attestation checkbox required to submit (UI-enforced — no
  attestation column in the schema) and obvious fee-demand language is
  blocked in the form. Editing a live placement sends it back to review.
- [x] Admin area: stats, pending-company queue (verify/reject with audit
  reason), pending-placement queue (approve/reject; approve disabled
  until the company is verified), all-companies and all-placements lists
  with suspend/close actions. Every action writes `admin_audit_log`.
- [x] Route protection: `/company/*` company-or-admin, `/admin` admin
  only, `/dashboard` signed-in students/admin; unauthenticated visitors
  go to `/login?next=…`, wrong roles get a clear message. Sessions stay
  in localStorage and authenticated queries run client-side under RLS,
  so `@supabase/ssr` is not needed yet (see `lib/auth.tsx`).
- [x] Auth polish: signup/resend use
  `emailRedirectTo = <origin>/login`; resend-confirmation on signup and
  on unconfirmed login; clearer login errors. **Supabase dashboard step:**
  Authentication → URL Configuration → Site URL =
  `https://auto-siwes-management.vercel.app` and add the same URL (plus
  `http://localhost:3000/login` for local dev) under Redirect URLs.
- [x] **Ran `supabase/migrations/0003_week2_company_creator_read.sql`**
  (Joel, 2026-12-28). Embedded-Postgres policy tests (26 checks) caught
  that without it, the creator cannot join their own pending company.
- [x] Live test passed 2026-12-28: company flow works end to end.

Week 3 (built locally 2026-12-28, pending push + migration 0004):

- [x] Student profile (`/dashboard/profile`): full name, phone, school,
  course, level, preferred states, skills, preferred duration (schema has
  no matric-number or SIWES-period columns). Completeness indicator on the
  dashboard and profile page. Apply rules (light, documented in
  `lib/student.ts`): school + course + level and an attached CV are
  required; the school placement letter is recommended, not blocking,
  because schools often issue it late.
- [x] Document vault (`/dashboard/documents`): upload/list/delete CV,
  placement letter, transcript, passport photo, other — private
  `student-documents` bucket, path scoped by user id, PDF/PNG/JPG/WebP
  up to 5 MB, signed-URL (10 min) open for the owner. Documents attached
  to an application cannot be deleted (UI + data layer + DB guard).
- [x] Save/unsave placements from listing cards and detail; saved list at
  `/dashboard/saved`.
- [x] Apply flow on placement detail: cover note + selected documents,
  duplicate applications prevented with a friendly message, closed/expired
  placements not appliable, and **sample listings blocked** with a clear
  notice (UI, data layer, and a DB guard trigger) — they are fictional.
- [x] Application tracker (`/dashboard/applications`): status badges,
  progress tracker, full timeline from `application_events`, withdraw
  action (terminal; cannot re-apply to the same placement).
- [x] Company applicant review (`/company/applicants` and per-placement
  `/company/placements/[id]/applicants`): filters, student profile, cover
  note, attached documents via signed URLs only, timeline, forward-only
  status updates with an optional note shown to the student.
- [x] In-app notifications for students and companies (unread badge in
  header, mark one/all read). No email yet (Week 4). Timeline events and
  notifications are written by DB triggers, not the client.
- [ ] **Run `supabase/migrations/0004_week3.sql`** in the SQL editor
  before testing Week 3 live (safe to re-run; run it before or right
  after pushing, since push auto-deploys). It adds: company read of
  attached document files in Storage, the sample-listing apply block,
  application transition guards, attached-document delete guard,
  trigger-written timeline events + notifications, event-note annotation,
  and a fix for an RLS infinite-recursion bug between `documents` and
  `application_documents` that would have broken attaching documents.
  Embedded-Postgres policy tests: 48/48 pass (student isolation, company
  sees only own applicants/attached docs, duplicate apply rejected,
  transitions, anon sees nothing private).
- [ ] Live test after push/deploy: student signup (second email) →
  complete profile → upload CV → save a placement → apply to the real
  test-company listing → confirm a sample listing cannot be applied to →
  company account reviews the applicant, opens the CV, moves to
  Shortlisted with a note → student sees badge, timeline, notification.

**The listings currently in the database are fictional sample data**
(descriptions begin "Sample listing."), labelled as such on every page via
an `isSample` flag detected at mapping time — the labelling switches itself
off once real listings replace them. Delete the seed rows before launch;
never present them as real placements.

Roadmap (from `MVP_PLAN.md`):

- **Week 2 — supply side:** company registration + verification, placement
  posting, admin approval queues. (Live and tested 2026-12-28.)
- **Week 3 — demand side:** student profile + document vault, apply flow,
  application tracker + timeline, company applicant review, notifications.
  (Built locally; see checklist above.)
- **Week 4 — trust & launch:** reports/moderation, deadline auto-close,
  seed 20–30 real verified listings, tests, deploy.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. With `.env.local` present (see below) the
public pages read live Supabase data; without it they fall back to the
fictional seed data, so the app still builds and runs offline.

Other scripts:

```bash
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

## Supabase connection

Already done for the live project on 2026-12-28: project created,
`0001_init.sql` + `seed.sql` + `0002_auth_profile_trigger.sql` +
`0003_week2_company_creator_read.sql` applied, `.env.local` written
locally (gitignored, never commit it), deployed to Vercel. Remaining
dashboard step: run
[`supabase/migrations/0004_week3.sql`](./supabase/migrations/0004_week3.sql)
in the SQL editor before testing Week 3 live. (Auth Site URL / Redirect
URLs: see the Week 2 checklist — set them if confirmation emails still
point at localhost.)

To recreate from scratch:

1. Create a project at [supabase.com](https://supabase.com) (free tier is fine).
2. In the Supabase dashboard, open **SQL Editor** and run
   [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql),
   then [`supabase/migrations/0002_auth_profile_trigger.sql`](./supabase/migrations/0002_auth_profile_trigger.sql),
   then [`supabase/migrations/0003_week2_company_creator_read.sql`](./supabase/migrations/0003_week2_company_creator_read.sql),
   then [`supabase/migrations/0004_week3.sql`](./supabase/migrations/0004_week3.sql).
   This creates all tables, enums, indexes, RLS policies, guard triggers,
   the private `student-documents` storage bucket, and the profile trigger.
3. (Optional, for sample data in the database) run
   [`supabase/seed.sql`](./supabase/seed.sql). Delete those rows before launch.
4. Copy `.env.example` to `.env.local` and fill in the values from
   **Project Settings → API Keys**:

   | Variable | Where it is used |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Browser + server Supabase clients |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable/anon key. Browser + server clients (RLS protects data) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Server only, optional for now. Bypasses RLS — never expose to the browser or commit it. |

5. Restart `npm run dev`. Public pages read live data; signup/login work
   against Supabase Auth.

To make yourself admin after signing up, run in the SQL editor (replace the
email):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

Sign up first, then log in once (that guarantees your `profiles` row
exists), then run the SQL above.

## Project structure

```
app/                  Routes (App Router)
  page.tsx            Landing
  placements/         List (search/filter) + [slug] detail
  login/ signup/      Auth pages (student/company role choice)
  dashboard/          Student: overview, applications, saved, documents, profile, notifications
  company/            Dashboard + onboarding, profile, placement new/edit, applicants, notifications
  admin/              Stats, approval queues, all companies/placements
components/           Header, footer, cards, badges, forms, route guard
lib/
  types.ts            Domain types mirroring the SQL schema
  placements.ts       Server data layer: live Supabase reads, seed fallback
  auth.tsx            Client auth state (session + profile role)
  company.ts          Company/placement/admin data layer (RLS, audit log)
  student.ts          Student profile/documents/saved/apply/tracker/notifications
  applicants.ts       Company applicant review + status transitions
  profile.ts          Ensures a profiles row exists after signup/login
  seed-data.ts        Fictional sample listings (offline fallback data)
  format.ts           Stipend/date/work-mode formatting
  supabase/           Config + browser/server/service-role client helpers
supabase/
  migrations/0001_init.sql   Schema + RLS + storage bucket
  migrations/0002_auth_profile_trigger.sql  profiles row on signup
  migrations/0003_week2_company_creator_read.sql  creator reads own company
  migrations/0004_week3.sql  Week 3: attached-doc access, apply guards, event/notification triggers
  seed.sql                   Sample data matching lib/seed-data.ts
proxy.ts              Real 404 status for unknown/hidden placement slugs
MVP_PLAN.md           The full MVP plan this build follows
```

## Trust & safety rules (enforced in schema, not just copy)

- Public reads only approved, unexpired placements from **verified**
  companies (RLS).
- Only admins verify companies or approve placements (guard triggers).
- Students can only withdraw their own application; companies move it
  through the review pipeline (guard trigger).
- One application per student per placement (unique constraint).
- Student documents live in a private bucket; companies see submitted
  documents only via server-minted signed URLs (Week 3).
- Nobody can promote themselves to admin (guard trigger).

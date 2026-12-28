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
- **Vercel** — hosting (later; nothing is deployed yet).

## Status: Week 1 foundation + live Supabase connected (2026-12-28)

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
  Auth. A `profiles` row is created on signup/login (`lib/profile.ts`);
  [`supabase/migrations/0002_auth_profile_trigger.sql`](./supabase/migrations/0002_auth_profile_trigger.sql)
  adds the equivalent database trigger and still needs to be run once in
  the Supabase SQL editor.
- Student / company / admin dashboard shells with clearly-labelled sample
  previews and Week 2–3 placeholders.
- Full database schema with RLS: [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql),
  plus matching sample data in [`supabase/seed.sql`](./supabase/seed.sql).
- Supabase client helpers (`lib/supabase/`) that degrade gracefully when env
  vars are absent — the app builds and runs with no `.env` at all.

**The listings currently in the database are fictional sample data**
(descriptions begin "Sample listing."), labelled as such on every page via
an `isSample` flag detected at mapping time — the labelling switches itself
off once real listings replace them. Delete the seed rows before launch;
never present them as real placements.

Roadmap (from `MVP_PLAN.md`):

- **Week 2 — supply side:** company registration + verification, placement
  posting, admin approval queues.
- **Week 3 — demand side:** student profile + document vault, apply flow,
  application tracker + timeline, company applicant review, notifications.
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
`0001_init.sql` + `seed.sql` applied, `.env.local` written locally
(gitignored, never commit it). One step remains: run
[`supabase/migrations/0002_auth_profile_trigger.sql`](./supabase/migrations/0002_auth_profile_trigger.sql)
once in the SQL editor so every new auth user gets a `profiles` row at the
database level (the app backstops this on signup/login meanwhile).

To recreate from scratch:

1. Create a project at [supabase.com](https://supabase.com) (free tier is fine).
2. In the Supabase dashboard, open **SQL Editor** and run
   [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql),
   then [`supabase/migrations/0002_auth_profile_trigger.sql`](./supabase/migrations/0002_auth_profile_trigger.sql).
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
  dashboard/          Student shell (Week 3 features previewed)
  company/dashboard/  Company shell (Week 2–3 previewed)
  admin/              Admin shell (Week 2/4 previewed)
components/           Header, footer, placement card, badges, dashboard shell
lib/
  types.ts            Domain types mirroring the SQL schema
  placements.ts       Server data layer: live Supabase reads, seed fallback
  profile.ts          Ensures a profiles row exists after signup/login
  seed-data.ts        Fictional sample listings (offline fallback data)
  format.ts           Stipend/date/work-mode formatting
  supabase/           Config + browser/server/service-role client helpers
supabase/
  migrations/0001_init.sql   Schema + RLS + storage bucket
  migrations/0002_auth_profile_trigger.sql  profiles row on signup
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

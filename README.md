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

## Status: Week 1 — foundation

Built:

- Landing page, placements list with working search/filter (state, course,
  stipend, verified-only, sorting), and placement detail pages.
- Login and signup pages with student/company role choice, wired to Supabase
  Auth. They activate once Supabase env vars are set; until then they show an
  honest "accounts open soon" notice.
- Student / company / admin dashboard shells with clearly-labelled sample
  previews and Week 2–3 placeholders.
- Full database schema with RLS: [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql),
  plus matching sample data in [`supabase/seed.sql`](./supabase/seed.sql).
- Supabase client helpers (`lib/supabase/`) that degrade gracefully when env
  vars are absent — the app builds and runs with no `.env` at all.

**All listings currently shown are fictional sample data**, labelled as such
on every page. They are replaced by real verified placements before launch.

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

Open http://localhost:3000. No environment variables are needed for the
Week 1 sample-data experience.

Other scripts:

```bash
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

## Connect Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier is fine).
2. In the Supabase dashboard, open **SQL Editor** and run
   [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql).
   This creates all tables, enums, indexes, RLS policies, guard triggers, and
   the private `student-documents` storage bucket.
3. (Optional, for sample data in the database) run
   [`supabase/seed.sql`](./supabase/seed.sql). Delete those rows before launch.
4. Copy `.env.example` to `.env.local` and fill in the values from
   **Project Settings → API**:

   | Variable | Where it is used |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Browser + server Supabase clients |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + server clients (RLS protects data) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Server only. Bypasses RLS — never expose to the browser or commit it. |

5. Restart `npm run dev`. Signup/login now work against Supabase Auth.

To make yourself admin after signing up, run in the SQL editor (replace the
email):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

Note: profile rows are created by the Week 2 auth flow; until then this is
for when that lands.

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
  seed-data.ts        Fictional sample listings (Week 1 UI data)
  format.ts           Stipend/date/work-mode formatting
  supabase/           Config + browser/server/service-role client helpers
supabase/
  migrations/0001_init.sql   Schema + RLS + storage bucket
  seed.sql                   Sample data matching lib/seed-data.ts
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

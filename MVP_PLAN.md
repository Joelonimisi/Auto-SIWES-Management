# Auto-SIWES-Management — MVP Build Plan

Prepared 2026-12-28. Core idea confirmed by Joel: a platform for Nigerian students to find SIWES placements, submit applications/documents, track placement/application status, and manage the student work-experience process in one place. Repo: Joelonimisi/Auto-SIWES-Management (public, empty at planning time).

## MVP goal

A student can discover a real, verified SIWES placement, apply with their documents in minutes, and track the application to acceptance — without WhatsApp forwards, stale PDFs, or paying anybody for "slots."

Launch wedge: start narrow and real (Federal University Lokoja / Kogi + computing & engineering students, listings seeded and verified by admin), then widen to Nigeria-wide once listings and trust exist. A Nigeria-wide empty marketplace helps nobody; a small board with real, current placements does.

## Roles (MVP)

1. **Student** — profile, browse/search, save, apply, track, document vault.
2. **Company / organisation** — verified profile, post placements, review applicants, update statuses.
3. **Admin (Joel)** — approve companies and listings, seed listings, moderate reports, manage categories, view stats.

School/coordinator portal is deliberately **phase 2**; admin covers that need at MVP scale.

## In scope for v0.1

### Student
- Auth (email/password + Google), profile: school, course, level, skills, preferred state/city, preferred duration/start window, phone.
- Document vault: CV, school placement/introduction letter, transcript (optional), passport photo — private storage, shared only with companies the student applies to.
- Browse/search/filter placements: state/city, industry, relevant courses, stipend (paid/unpaid/amount range), duration, deadline, verified-only.
- Placement detail page: company, location, slots, courses accepted, requirements, stipend, deadline, how selection works.
- Save/bookmark placements; deadline reminders.
- One-click apply using profile + vault documents, with a short cover note; duplicate applications to the same placement blocked.
- Application tracker with clear statuses: Saved → Applied → Under review → Shortlisted → Interview → Accepted / Rejected / Withdrawn, plus a timeline of every status change.
- In-app + email notifications on status changes and approaching deadlines.

### Company
- Registration with verification details: organisation name, address, official email/domain, website, contact person, CAC number where applicable. No listing goes live until admin approves the company.
- Post placements: title, department, location, slots, courses accepted, duration, start window, stipend, requirements, deadline.
- Applicant list per placement, view applicant profile + submitted documents, move applicants through statuses, add a note visible to the student on status change.
- Close/extend a placement; expired deadlines auto-close.

### Admin
- Approve/reject companies and listings with reasons.
- Seed verified listings manually (the cold-start engine).
- Reports queue (fake listing, fee demand, wrong info), takedown, audit log of admin actions.
- Basic stats: students, companies, live placements, applications, acceptances.

### Trust & safety (non-negotiable, this is the product)
- "Verified" badge only after admin checks the organisation exists and the contact is real.
- Hard rule displayed everywhere: **students never pay for placement through this platform**; a listing demanding fees gets reported and removed.
- Documents are private by default (signed URLs, row-level security); only the company applied to can open them.
- Stale-listing control: deadlines required, auto-close on expiry, "last confirmed" date on each listing.

## Out of scope for v0.1 (phase 2+)

- School/coordinator dashboards, supervisor assessments, digital logbook.
- ITF form automation (placement/acceptance paperwork generation).
- Payments (Paystack) — no charging students at MVP; company-side plans can come later.
- In-app chat (status notes + email first), AI matching/recommendations.
- Native mobile app — responsive PWA-grade web first.
- Map view (Leaflet/OpenStreetMap) — list + filters first.

## Stack (decisive recommendation)

- **Next.js (App Router) + TypeScript** — Joel's React/TS strength, SEO-friendly public listing pages (students find placements via Google), one codebase for student/company/admin.
- **Supabase** — Postgres (the data is deeply relational: students ↔ applications ↔ placements ↔ companies ↔ status history), Auth, Storage for documents, Row Level Security for document privacy. This avoids the Firebase Storage/Blaze wall hit on MIAgents and the awkward relational queries Firestore would force here.
- **Tailwind CSS + shadcn/ui** — fast, senior-looking UI without hand-rolling components.
- **Resend** for transactional email; in-app notifications in Postgres.
- **Vercel** hosting (already Joel's setup), Supabase free tier to start.
- Zod for validation, React Hook Form for the long forms.

## Data model (core tables)

- `profiles` (id, role, full_name, phone, avatar_url)
- `student_profiles` (profile_id, school, course, level, skills[], preferred_states[], preferred_duration)
- `companies` (id, name, slug, industry, state, city, address, website, official_email, cac_number, verification_status, verified_at)
- `company_members` (company_id, profile_id, member_role)
- `placements` (id, company_id, title, department, description, state, city, work_mode, slots, duration_months, start_window, stipend_type, stipend_amount, deadline, status, last_confirmed_at)
- `placement_courses` (placement_id, course) — which courses a placement accepts
- `documents` (id, student_id, doc_type, storage_path, file_name, uploaded_at)
- `applications` (id, placement_id, student_id, status, cover_note, submitted_at, unique(placement_id, student_id))
- `application_documents` (application_id, document_id) — snapshot of what was submitted
- `application_events` (id, application_id, from_status, to_status, note, actor_id, created_at) — the tracker timeline
- `saved_placements` (student_id, placement_id)
- `notifications` (id, profile_id, type, payload, read_at, created_at)
- `reports` (id, reporter_id, target_type, target_id, reason, status)
- `admin_audit_log` (id, admin_id, action, target, details, created_at)

RLS rules: students see only their own applications/documents; companies see only applicants to their own placements; public sees only approved, unexpired placements; admin sees all.

## Pages

Public: `/` (hero + search + featured verified placements), `/placements`, `/placements/[slug]`, `/companies/[slug]`, `/for-companies`, `/how-it-works`, auth pages.
Student: `/dashboard`, `/dashboard/applications`, `/dashboard/saved`, `/dashboard/documents`, `/dashboard/profile`, `/dashboard/notifications`.
Company: `/company/dashboard`, `/company/placements`, `/company/placements/new`, `/company/placements/[id]/applicants`.
Admin: `/admin`, `/admin/companies`, `/admin/placements`, `/admin/reports`, `/admin/stats`.

## Build milestones (4 weeks, part-time realistic)

1. **Week 1 — Foundation:** repo scaffold (Next.js/TS/Tailwind/shadcn), Supabase project, schema + RLS, auth + role routing, design system, landing + placements list with seed data.
2. **Week 2 — Supply side:** company registration + verification flow, placement posting, admin approval queues, public search/filter/detail pages.
3. **Week 3 — Demand side:** student profile + document vault, apply flow, application tracker + timeline, company applicant review + status updates, notifications (in-app + email).
4. **Week 4 — Trust & launch:** reports/moderation, deadline auto-close + reminders, empty states, mobile polish, seed 20–30 real verified listings, tests on critical flows (apply, status change, RLS), README, deploy to Vercel, link from joelonimisi.cv as proof.

## Acceptance criteria (demo script)

1. A new student signs up, completes profile, uploads CV + placement letter.
2. They filter placements by Kogi + Computer Science + stipend, open a verified listing, and apply in under 2 minutes.
3. The company sees the application, opens the documents, moves the student to Shortlisted; the student gets an email + in-app notification and sees it on their timeline.
4. Company marks Accepted; tracker shows Accepted with full history.
5. An unverified company's listing never appears publicly; an expired listing auto-closes; a second student cannot see the first student's documents (RLS proven).
6. Admin can seed a listing, approve a company, and remove a reported listing — all in the audit log.

## Risks & mitigations

- **Cold start (no listings):** admin-seeded verified listings first; recruit companies directly; launch wedge narrow (FUL/Kogi) so "real and current" beats "big and empty."
- **Fake companies / fee scams:** verification before publishing, no-fee rule, reports + fast takedown, verified badge meaning something.
- **Stale listings:** required deadlines, auto-close, last-confirmed dates, reminder to companies before expiry.
- **Document privacy:** private storage buckets, signed URLs, RLS, minimal document set at MVP.
- **Scope creep:** logbook/coordinator/ITF automation are phase 2, however tempting.

## Open decisions for Joel

1. Launch audience: FUL/Kogi-first (recommended) or Nigeria-wide from day one?
2. Companies self-post after verification (recommended) or admin-seeded only at first?
3. Product name: keep Auto-SIWES-Management, or brand it (e.g. SIWES Placement Platform) with the repo renamed later?
4. Stipend shown as exact amount, range, or just Paid/Unpaid?

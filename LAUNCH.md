# Launch checklist — Auto-SIWES-Management (SIWES Placements)

Owner tags: **[Joel]** = only Joel can do it (accounts, outreach, decisions).
**[Maverick]** = Maverick can do it on request. **[Either]** = whoever gets
there first. Nothing here has been done yet unless ticked.

The platform is functionally complete (Weeks 1–4) and live at
**https://siwesmanager.cv** (custom domain + email set up 2026-12-28;
https://auto-siwes-management.vercel.app still works as a fallback).
Launch is now mostly about real listings and trust, not code.

---

## 1. Database: migration 0005 — done 2026-12-28, pg_cron confirmed 2026-12-29

- [x] Supabase → SQL Editor → ran `supabase/migrations/0005_week4.sql`
      (Joel, 2026-12-28, no error reported; reports hardening + deadline
      auto-close + pg_cron schedule). Safe to re-run.
- [x] pg_cron schedule confirmed 2026-12-29 (read-only dashboard + SQL
      check): extension enabled, job `close-expired-placements`,
      `15 0 * * *` (01:15 WAT daily), active; first run 2026-12-29
      01:15 WAT succeeded.
- [ ] Confirm the sample-data warning shows in `/admin` (it should, until
      step 4).

## 2. Supabase Auth URLs — set 2026-12-28, live tests open

Confirmation emails pointed at localhost during the first signup test;
URLs were fixed, then moved to the custom domain on 2026-12-28. Custom
SMTP is also on: auth emails send from
`SIWES Placements <noreply@siwesmanager.cv>` via Resend (§5).

- [x] Supabase → Authentication → URL Configuration:
      - Site URL = `https://siwesmanager.cv`
      - Redirect URLs include `https://siwesmanager.cv/login`,
        `https://siwesmanager.cv/reset-password`, the vercel.app
        equivalents (fallback), and localhost URLs (local dev)
- [ ] Test: sign up with a fresh email alias → confirmation link lands on
      the live site login page, not localhost.
- [ ] Test: "Forgot password?" on `/login` → reset email arrives → link
      lands on `/reset-password` on the live site → set a new password →
      log in with it. (If the link lands on the homepage or localhost,
      the `/reset-password` Redirect URL above is missing.)

## 3. Real listings: seed 20–30 verified placements **[Joel, Maverick helps]**

This is the launch. An empty platform helps nobody; 20–30 real, verified
FUL/Kogi listings with real deadlines does.

### Who to approach (FUL/Kogi-first)

Aim for a mix across courses FUL students actually study:

- [ ] Lokoja tech/IT firms and cybercafés-turned-IT-services, computer
      training centres
- [ ] Banks and microfinance banks with Lokoja branches (IT/operations)
- [ ] State ministries, agencies, and parastatals in Lokoja (ICT units,
      works, agriculture, health)
- [ ] Hospitals/clinics with records/IT units; the teaching hospital
- [ ] Ajaokuta Steel / National Iron Ore Mining (Itakpe) and contractors —
      engineering placements
- [ ] Construction firms, hotels, media houses/radio stations in Lokoja
- [ ] Kogi State University (Anyigba) and FUL itself (ICT directorate,
      library, labs) — internal placements
- [ ] NGOs and development programmes with Kogi offices

Maverick can build the target list (names, locations, contact channels)
from public sources; Joel makes the actual approach (in person works best
in Lokoja — walk in with the site open on your phone).

Target list built 2026-12-28: `OUTREACH_TARGETS.md` (35 prioritised
FUL/Kogi organisations, first-10 approach sequence). Outreach drafts
prepared 2026-12-29 and kept local (not in this public repo).
**Nobody contacted yet** — Joel sends/visits himself.

### Template message for companies

> Hello, I'm Joel, a Computer Science student at Federal University
> Lokoja. I'm building SIWES Placements, a free platform where FUL/Kogi
> students find verified SIWES placements and apply with their documents —
> no agents, and students never pay for placement.
>
> If [Organisation] takes SIWES students, you can post your placement free
> at siwesmanager.cv: register, we verify the
> organisation, and your listing goes public with your deadline and slots.
> Applications come to your dashboard with CVs attached — no WhatsApp
> forwards to sort through.
>
> I can help you set it up in five minutes. How many SIWES students do you
> usually take, and for which courses?

Shorter WhatsApp version: same, first two paragraphs only.

### Verification steps before clicking "Verify" in /admin

- [ ] Organisation is real: physical address exists / known locally, or
      website + official email domain match the name.
- [ ] CAC number provided and plausible (check format; full registry check
      if anything smells off).
- [ ] Contact person reachable on the official email/phone.
- [ ] Placement details sane: real deadline, slots, stipend stated
      (paid/unpaid/negotiable), duties match the organisation.
- [ ] **No fees, ever.** If they mention charging students anything,
      do not verify; explain the rule once, then walk away.
- [ ] Record what you checked in the audit-log reason field
      (e.g. "Visited office 12 Jan; CAC + official email checked").

- [ ] First 5 listings live and checked on the public site.
- [ ] 20–30 listings live across at least 4 course areas.
- [ ] Each listing's deadline is real; expired ones auto-close nightly
      (migration 0005).

## 4. Remove sample data **[Joel runs, Maverick verifies]**

Only after real listings exist (an empty site looks broken):

- [ ] Supabase SQL Editor → run `supabase/remove_samples.sql`. It previews
      counts, deletes only the 8 seed companies + 8 seed placements by
      their fixed UUIDs, and verifies zero remain. Safe to re-run.
- [ ] Confirm: public `/placements` shows only real listings, no sample
      banner, `/admin` sample warning gone.
- [ ] Decide on the offline seed fallback (`lib/seed-data.ts`): keep for
      local dev, or remove so a Supabase outage shows an error instead of
      fictional listings. **[Joel decision; Maverick implements]**
      Recommendation: keep until launch is stable, then remove.

## 5. Email notifications (Resend) — configured live 2026-12-28

Email is coded and **off by default** in code; it is ON in production
since 2026-12-28. **Never paste the API key or service-role key in
chat** — they live only in Vercel env vars (Joel pasted them himself).

- [x] Resend account (signs in with GitHub).
- [x] Sending domain `siwesmanager.cv` added and **Verified** in Resend
      (DKIM/SPF/DMARC DNS records at ola.cv, 2026-12-28).
- [x] Resend API key `auto-siwes-production` created (sending access).
- [x] Supabase custom SMTP enabled: sender
      `SIWES Placements <noreply@siwesmanager.cv>`, host
      `smtp.resend.com`, username `resend` — auth emails (confirmation,
      password reset) now send from the domain, not Supabase's default.
- [x] Vercel env vars set (Production + Preview): `RESEND_API_KEY`,
      `EMAIL_FROM` = `SIWES Placements <noreply@siwesmanager.cv>`,
      `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` =
      `https://siwesmanager.cv`.
- [x] Redeployed; siwesmanager.cv verified live over HTTPS.
- [ ] Test each trigger with your test accounts: apply (company gets
      email), shortlist (student gets email), verify a company, approve a
      placement. Check spam folder and Resend's dashboard logs.
- [ ] Note: the service-role key bypasses RLS. It lives only in Vercel
      server env vars — never in the repo, never `NEXT_PUBLIC_`, never chat.

What sends: new application → company; status change → student; company
verified → company; placement approved → company. In-app notifications
work regardless.

## 6. Support contact — inbox done 2026-12-29

- [x] Support inbox live: `support@siwesmanager.cv` forwards to Joel's
      Gmail via ImprovMX (free plan; MX + SPF records at ola.cv).
      Verified 2026-12-29 — test email delivered to Gmail. Only the
      `support@` alias exists (catch-all deleted, so mail to other
      addresses at the domain bounces). Receive-only: replies go out
      from Joel's Gmail address, not from `support@` (ImprovMX free has
      no SMTP sending).
- [x] Published on the site: footer Legal column, `/privacy` contact
      wording, `/terms` Contact section, notification-email footer, and
      the company rejected/suspended banners. (Prepared locally
      2026-12-29; goes live on the next push to `main`.)
- [ ] Decide who checks reports daily during launch week (fee-demand
      reports are the priority queue in `/admin`).

## 7. Custom domain — done 2026-12-28

- [x] Joel bought `siwesmanager.cv` (registrar: ola.cv, renews
      2027-12-28).
- [x] Vercel → Domains: `siwesmanager.cv` (Production) +
      `www.siwesmanager.cv` (307 redirect to apex); DNS records added at
      ola.cv; HTTPS live; vercel.app address kept as fallback.
- [x] `NEXT_PUBLIC_SITE_URL` = `https://siwesmanager.cv` in Vercel;
      Supabase Auth Site URL + Redirect URLs updated (§2); Resend sending
      domain verified (§5); redeployed and verified live.
- [x] Support inbox on the domain (§6) — ImprovMX forwarding live and
      verified 2026-12-29.

## 8. Backup / export **[Either]**

- [ ] Supabase free tier has limited backups. Before launch and monthly:
      Supabase → Database → Backups (check what's included on your plan),
      and/or export key tables (companies, placements, applications,
      profiles) via Table Editor → Export CSV. Store exports somewhere
      private — they contain student data.
- [ ] Note the free-tier limits that could bite: database size, storage
      (student documents), and project pausing after inactivity. Upgrade
      decision is Joel's when real usage arrives.

## 9. Go-live smoke test **[Either — run after steps 1–5]**

On the live site, with fresh test accounts:

- [ ] Public: home, `/placements`, a real placement page, `/privacy`,
      `/terms` load; no sample banner; 404 page on a bad URL.
- [ ] Student: signup → confirmation email lands on live login → profile →
      upload CV → save → apply → tracker shows Applied.
- [ ] Company: signup → onboarding → admin verifies → post placement →
      admin approves → listing public.
- [ ] Company shortlists the student with a note → student sees badge,
      timeline, notification (+ email if Resend is on).
- [ ] Report flow: student reports a listing ("asked for a fee") → admin
      sees it first in the queue → dismiss/close/suspend works and writes
      the audit log.
- [ ] Deadline: a placement past its deadline is not public and shows
      closed/expired in the company dashboard.
- [ ] Mobile: repeat the student flow on a phone (TECNO) — no overflow,
      forms usable.
- [ ] Share a placement link on WhatsApp — preview card (title,
      description, image) looks right.

## 10. Announce **[Joel]**

- [ ] FUL departmental groups / SIWES coordinators: share the link with
      the students-never-pay rule front and centre.
- [ ] Ask the first verified companies to share with their networks.
- [ ] Watch `/admin` daily for the first two weeks: verification queue,
      reports, expiring listings.

---

### Still-open product decisions (from MVP_PLAN.md)

- FUL/Kogi-first vs Nigeria-wide at launch (plan assumes FUL/Kogi-first).
- Company self-posting after verification (built) vs admin-seeded only.
- Product name (domain settled: siwesmanager.cv, §7).
- Stipend display: exact amount vs range vs Paid/Unpaid (built: exact
  amount when paid).
- Phase 2 candidates: school/coordinator portal, digital logbook,
  acceptance letters, ITF paperwork.

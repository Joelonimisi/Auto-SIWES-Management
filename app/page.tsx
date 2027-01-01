import Link from "next/link";
import { Suspense } from "react";
import { SampleDataNotice } from "@/components/badges";
import { PlacementCard } from "@/components/placement-card";
import { getPlacements } from "@/lib/placements";

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Find a verified placement",
    body: "Search by state, course, stipend, and deadline. Every organisation is checked before its listings go live, and every listing carries a deadline and a last-confirmed date.",
  },
  {
    step: "2",
    title: "Apply with your documents",
    body: "Keep your CV and school placement letter in one private document vault, then apply to a placement in minutes. Your documents are only visible to the organisation you apply to.",
  },
  {
    step: "3",
    title: "Track to acceptance",
    body: "Follow your application from Applied to Under review, Shortlisted, Interview, and Accepted — with a timeline and email updates at every step. No more guessing.",
  },
];

const TRUST_RULES = [
  {
    title: "Students never pay for placement",
    body: "No placement may charge a student for a slot, a form, or an introduction. Paid training is labelled as such with its total fee upfront — anything else demanding money gets reported and removed.",
  },
  {
    title: "Verified organisations only",
    body: "A company cannot publish a placement until we have checked that the organisation exists and its contact is real. The verified badge means that check happened.",
  },
  {
    title: "No stale listings",
    body: "Every placement has a deadline, closes automatically when it passes, and shows when it was last confirmed — so you never apply to a dead listing.",
  },
  {
    title: "Your documents stay private",
    body: "Your CV and placement letter are stored privately and shared only with organisations you choose to apply to. Nobody else can open them.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="border-b border-neutral-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
              Starting with Federal University Lokoja &amp; Kogi State
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl">
              Find a SIWES placement you can trust.
            </h1>
            <p className="mt-5 text-lg leading-8 text-neutral-600">
              Verified placements, one application with your documents, and a
              tracker that shows exactly where your application stands — without
              WhatsApp forwards, stale PDFs, or paying anybody for a slot.
            </p>
          </div>

          <form
            action="/placements"
            method="get"
            className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row"
          >
            <label className="sr-only" htmlFor="hero-search">
              Search placements by role, company, city, or course
            </label>
            <input
              id="hero-search"
              name="q"
              type="search"
              placeholder="Search by role, company, city, or course…"
              className="w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-emerald-800 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              Search placements
            </button>
          </form>

          <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-neutral-700">
            <li className="flex items-center gap-2">
              <CheckIcon /> Verified organisations
            </li>
            <li className="flex items-center gap-2">
              <CheckIcon /> No fees for placements, ever
            </li>
            <li className="flex items-center gap-2">
              <CheckIcon /> Deadlines enforced — no stale listings
            </li>
          </ul>
        </div>
      </section>

      {/* Featured placements */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
              Featured placements
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Verified placements with deadlines and stipends stated up front.
            </p>
          </div>
          <Link
            href="/placements"
            className="text-sm font-semibold text-emerald-800 hover:text-emerald-900"
          >
            Browse all placements →
          </Link>
        </div>

        <Suspense fallback={<FeaturedLoading />}>
          <FeaturedPlacements />
        </Suspense>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-neutral-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">How it works</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-600">
            Built around the actual SIWES process: placement letter from your
            school, application to an organisation, acceptance, then your
            industrial training.
          </p>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <li key={item.step}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-800 text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-neutral-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-neutral-600">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust & safety */}
      <section id="trust" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Trust &amp; safety</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-600">
          Students get scammed every SIWES season by fake placements and fee
          demands. These rules are the product, not fine print.
        </p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {TRUST_RULES.map((rule) => (
            <div key={rule.title} className="rounded-xl border border-neutral-200 bg-white p-5">
              <h3 className="text-base font-semibold text-neutral-900">{rule.title}</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-600">{rule.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* For companies */}
      <section id="for-companies" className="border-t border-neutral-200 bg-emerald-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Taking SIWES students this year?
            </h2>
            <p className="mt-2 text-base leading-7 text-emerald-100">
              Post your placement once, receive applications with CVs and school
              placement letters attached, and move students through review,
              shortlist, and acceptance in one dashboard. Verification keeps the
              board credible for everyone.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
            <Link
              href="/signup"
              className="rounded-lg bg-white px-6 py-3 text-center text-base font-semibold text-emerald-900 transition-colors hover:bg-emerald-50"
            >
              Create company account
            </Link>
            <Link
              href="/company/dashboard"
              className="rounded-lg border border-emerald-300 px-6 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              See company dashboard
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

async function FeaturedPlacements() {
  const { placements, hasSampleData } = await getPlacements();
  const featured = placements
    .filter((p) => p.company.verificationStatus === "verified")
    .slice(0, 3);
  return (
    <>
      {hasSampleData && (
        <>
          <p className="mt-4 text-sm text-neutral-600">
            A preview of how listings will look once real verified placements
            are live.
          </p>
          <SampleDataNotice className="mt-4" />
        </>
      )}
      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {featured.map((placement) => (
          <PlacementCard key={placement.id} placement={placement} />
        ))}
      </div>
    </>
  );
}

function FeaturedLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading placements"
      className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
    >
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-64 rounded-xl border border-neutral-200 bg-white" />
      ))}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-emerald-700"
      aria-hidden="true"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

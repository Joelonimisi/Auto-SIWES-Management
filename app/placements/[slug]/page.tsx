import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyPanel } from "@/components/apply-panel";
import { ReportButton } from "@/components/report-button";
import { SampleBadge, SampleDataNotice, VerifiedBadge } from "@/components/badges";
import { formatDate, formatStipend, workModeLabel } from "@/lib/format";
import { getPlacementBySlug } from "@/lib/placements";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const placement = await getPlacementBySlug(slug);
  if (!placement) notFound();
  return {
    title: `${placement.title} at ${placement.company.name}`,
    description: placement.description,
    openGraph: {
      title: `${placement.title} at ${placement.company.name} · SIWES Placements`,
      description: placement.description,
      type: "website",
    },
    // Fictional sample listings must never be indexed as real placements.
    robots: placement.isSample ? { index: false, follow: false } : undefined,
  };
}

// Blocking route: the placement lookup decides 200 vs 404, so it must
// finish before the response starts (streaming would send 200 + 404 UI).
export const instant = false;

export default async function PlacementDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const placement = await getPlacementBySlug(slug);
  if (!placement) notFound();

  const facts = [
    { label: "Location", value: `${placement.city}, ${placement.state}` },
    { label: "Work mode", value: workModeLabel(placement.workMode) },
    { label: "Stipend", value: formatStipend(placement) },
    { label: "Duration", value: `${placement.durationMonths} months` },
    { label: "Slots available", value: String(placement.slots) },
    { label: "Start window", value: placement.startWindow },
    { label: "Apply by", value: formatDate(placement.deadline) },
    { label: "Last confirmed", value: formatDate(placement.lastConfirmedAt) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Link href="/placements" className="text-sm font-semibold text-emerald-800 hover:text-emerald-900">
        ← All placements
      </Link>

      {placement.isSample && <SampleDataNotice className="mt-6" />}

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        <article className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <VerifiedBadge status={placement.company.verificationStatus} />
            {placement.isSample && <SampleBadge />}
          </div>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-neutral-900">
            {placement.title}
          </h1>
          <p className="mt-2 text-base text-neutral-600">
            {placement.company.name} · {placement.department} · {placement.company.industry}
          </p>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-neutral-900">About this placement</h2>
            <p className="mt-2 text-base leading-7 text-neutral-700">{placement.description}</p>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-neutral-900">What you will do</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-7 text-neutral-700">
              {placement.responsibilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-neutral-900">Requirements</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-7 text-neutral-700">
              {placement.requirements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-neutral-900">Courses accepted</h2>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {placement.courses.map((course) => (
                <li
                  key={course}
                  className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm text-neutral-700"
                >
                  {course}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-neutral-900">How selection works</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-base leading-7 text-neutral-700">
              <li>Apply here with your CV and school placement letter.</li>
              <li>The organisation reviews applications and shortlists candidates.</li>
              <li>Shortlisted students are invited to interview; you will see every status change in your tracker and notifications.</li>
              <li>Accepted students receive confirmation here — no payment is required at any step.</li>
            </ol>
          </section>
        </article>

        <aside className="lg:col-span-1">
          <div className="rounded-xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold text-neutral-900">Placement details</h2>
            <dl className="mt-4 space-y-3">
              {facts.map((fact) => (
                <div key={fact.label} className="flex items-baseline justify-between gap-4 text-sm">
                  <dt className="text-neutral-500">{fact.label}</dt>
                  <dd className="text-right font-medium text-neutral-900">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <ApplyPanel placement={placement} />

            <div className="mt-6 border-t border-neutral-100 pt-4 text-sm leading-6 text-neutral-600">
              <p className="font-medium text-emerald-900">
                Students never pay for placement.
              </p>
              <p className="mt-1">
                If anyone asks you for money for this placement, it is a scam —
                report it and do not pay.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                <ReportButton
                  targetType="placement"
                  targetId={placement.id}
                  targetLabel={placement.title}
                />
                <ReportButton
                  targetType="company"
                  targetId={placement.company.id}
                  targetLabel={placement.company.name}
                />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

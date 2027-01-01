import Link from "next/link";
import { PaidTrainingBadge, SampleBadge, VerifiedBadge } from "./badges";
import { SavePlacementButton } from "./save-placement-button";
import { formatDate, formatStipend, workModeLabel } from "@/lib/format";
import type { Placement } from "@/lib/types";

export function PlacementCard({ placement }: { placement: Placement }) {
  return (
    <article className="flex flex-col rounded-xl border border-neutral-200 bg-white p-5 transition-shadow hover:shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <PaidTrainingBadge
          listingType={placement.listingType}
          trainingFeeAmount={placement.trainingFeeAmount}
        />
        <VerifiedBadge status={placement.company.verificationStatus} />
        {placement.isSample && <SampleBadge />}
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-neutral-900">
        <Link href={`/placements/${placement.slug}`} className="hover:text-emerald-800">
          {placement.title}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-neutral-600">
        {placement.company.name} · {placement.department}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wide text-neutral-500">Location</dt>
          <dd className="mt-0.5 font-medium text-neutral-800">
            {placement.city}, {placement.state} · {workModeLabel(placement.workMode)}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-neutral-500">Stipend</dt>
          <dd className="mt-0.5 font-medium text-neutral-800">{formatStipend(placement)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-neutral-500">Duration</dt>
          <dd className="mt-0.5 font-medium text-neutral-800">
            {placement.durationMonths} months · {placement.slots} slots
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-neutral-500">Apply by</dt>
          <dd className="mt-0.5 font-medium text-neutral-800">{formatDate(placement.deadline)}</dd>
        </div>
      </dl>

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Courses accepted">
        {placement.courses.map((course) => (
          <li
            key={course}
            className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-700"
          >
            {course}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-4">
        <div>
          <p className="text-xs text-neutral-500">
            Last confirmed {formatDate(placement.lastConfirmedAt)}
          </p>
          <SavePlacementButton placementId={placement.id} placementSlug={placement.slug} />
        </div>
        <Link
          href={`/placements/${placement.slug}`}
          className="text-sm font-semibold text-emerald-800 hover:text-emerald-900"
        >
          {placement.listingType === "training" ? "View training →" : "View placement →"}
        </Link>
      </div>
    </article>
  );
}

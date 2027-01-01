import { formatNaira } from "@/lib/format";
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
  type ListingType,
  type PlacementStatus,
  type VerificationStatus,
} from "@/lib/types";

export function VerifiedBadge({ status }: { status: VerificationStatus }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-200">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 6L9 17l-5-5" />
        </svg>
        Verified organisation
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
      Verification pending
    </span>
  );
}

/**
 * Prominent amber label for paid training listings. Must appear wherever
 * a training listing is shown, so it can never be mistaken for a free
 * placement. Renders nothing for placements.
 */
export function PaidTrainingBadge({
  listingType,
  trainingFeeAmount,
}: {
  listingType: ListingType;
  trainingFeeAmount: number | null;
}) {
  if (listingType !== "training") return null;
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-400">
      Paid training{trainingFeeAmount != null ? ` · ${formatNaira(trainingFeeAmount)} total` : ""}
    </span>
  );
}

export function SampleBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-neutral-600 ring-1 ring-inset ring-neutral-300">
      Sample listing
    </span>
  );
}

/**
 * Banner shown on every surface that renders Week 1 sample data, so sample
 * listings are never mistaken for real, live placements.
 */
export function SampleDataNotice({ className = "" }: { className?: string }) {
  return (
    <div
      role="note"
      className={`rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 ${className}`}
    >
      <strong className="font-semibold">Sample data.</strong> These listings are
      fictional examples shown while the platform is being built. Real, verified
      placements will replace them before launch — do not apply to these.
    </div>
  );
}


const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  pending: "Verification pending",
  verified: "Verified organisation",
  rejected: "Verification rejected",
  suspended: "Suspended",
};

export function VerificationStatusBadge({ status }: { status: VerificationStatus }) {
  const styles: Record<VerificationStatus, string> = {
    verified: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    pending: "bg-amber-50 text-amber-800 ring-amber-200",
    rejected: "bg-red-50 text-red-800 ring-red-200",
    suspended: "bg-red-50 text-red-800 ring-red-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      {VERIFICATION_LABELS[status]}
    </span>
  );
}

export const PLACEMENT_STATUS_LABELS: Record<PlacementStatus, string> = {
  draft: "Draft",
  pending_review: "Pending review",
  approved: "Live",
  rejected: "Rejected",
  closed: "Closed",
};

export function PlacementStatusBadge({ status }: { status: PlacementStatus }) {
  const styles: Record<PlacementStatus, string> = {
    approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    pending_review: "bg-amber-50 text-amber-800 ring-amber-200",
    draft: "bg-neutral-100 text-neutral-700 ring-neutral-300",
    rejected: "bg-red-50 text-red-800 ring-red-200",
    closed: "bg-neutral-100 text-neutral-500 ring-neutral-300",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      {PLACEMENT_STATUS_LABELS[status]}
    </span>
  );
}


export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const styles: Record<ApplicationStatus, string> = {
    applied: "bg-sky-50 text-sky-800 ring-sky-200",
    under_review: "bg-amber-50 text-amber-800 ring-amber-200",
    shortlisted: "bg-violet-50 text-violet-800 ring-violet-200",
    interview: "bg-violet-50 text-violet-800 ring-violet-200",
    accepted: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    rejected: "bg-red-50 text-red-800 ring-red-200",
    withdrawn: "bg-neutral-100 text-neutral-500 ring-neutral-300",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  );
}

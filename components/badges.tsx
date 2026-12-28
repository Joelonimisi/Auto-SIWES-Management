import type { VerificationStatus } from "@/lib/types";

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

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">
        This page does not exist
      </h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-7 text-neutral-600">
        The link may be old, or the placement may have closed or been removed.
        Browse current verified placements instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/placements"
          className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
        >
          Browse placements
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-50"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

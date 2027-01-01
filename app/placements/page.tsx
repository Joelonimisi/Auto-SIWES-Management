import type { Metadata } from "next";
import { Suspense } from "react";
import { SampleDataNotice } from "@/components/badges";
import { PlacementsBrowser } from "@/components/placements-browser";
import { getPlacements } from "@/lib/placements";

export const metadata: Metadata = {
  title: "SIWES placements",
  description:
    "Browse verified SIWES placements by state, course, stipend, and deadline. Students never pay for placement.",
  openGraph: {
    title: "SIWES placements · SIWES Manager",
    description:
      "Browse verified SIWES placements by state, course, stipend, and deadline. Students never pay for placement.",
    type: "website",
  },
};

export default function PlacementsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">SIWES placements</h1>
      <p className="mt-2 max-w-2xl text-base leading-7 text-neutral-600">
        Verified organisations, clear deadlines, and stipends stated up front.
        Students never pay for placement. Paid training listings are labelled
        with their total fee — report any other listing that asks for money.
      </p>

      <div className="mt-6">
        <Suspense fallback={<PlacementsLoading />}>
          <PlacementsResults searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function PlacementsResults({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, { placements, hasSampleData }] = await Promise.all([
    searchParams,
    getPlacements(),
  ]);
  return (
    <>
      {hasSampleData && <SampleDataNotice className="mb-6" />}
      <PlacementsBrowser placements={placements} initialQuery={q ?? ""} />
    </>
  );
}

function PlacementsLoading() {
  return (
    <div aria-busy="true" aria-label="Loading placements">
      <div className="h-36 rounded-xl border border-neutral-200 bg-white" />
      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-64 rounded-xl border border-neutral-200 bg-white" />
        ))}
      </div>
    </div>
  );
}

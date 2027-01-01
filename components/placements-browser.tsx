"use client";

import { useMemo, useState } from "react";
import { PlacementCard } from "./placement-card";
import type { Placement } from "@/lib/types";

type StipendFilter = "any" | "paid" | "unpaid";
type ListingFilter = "all" | "placement" | "training";
type SortOrder = "deadline" | "stipend-desc" | "slots-desc";

const inputClasses =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const labelClasses = "block text-xs font-semibold uppercase tracking-wide text-neutral-500";

export function PlacementsBrowser({
  placements,
  initialQuery = "",
}: {
  placements: Placement[];
  initialQuery?: string;
}) {
  const states = useMemo(
    () => Array.from(new Set(placements.map((p) => p.state))).sort(),
    [placements],
  );
  const courses = useMemo(
    () => Array.from(new Set(placements.flatMap((p) => p.courses))).sort(),
    [placements],
  );
  const hasSampleData = placements.some((p) => p.isSample);
  const [query, setQuery] = useState(initialQuery);
  const [state, setState] = useState("any");
  const [course, setCourse] = useState("any");
  const [stipend, setStipend] = useState<StipendFilter>("any");
  const [listing, setListing] = useState<ListingFilter>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<SortOrder>("deadline");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = placements.filter((placement) => {
      if (state !== "any" && placement.state !== state) return false;
      if (course !== "any" && !placement.courses.includes(course)) return false;
      if (stipend === "paid" && placement.stipendType !== "paid") return false;
      if (stipend === "unpaid" && placement.stipendType !== "unpaid") return false;
      if (listing !== "all" && placement.listingType !== listing) return false;
      if (verifiedOnly && placement.company.verificationStatus !== "verified") return false;
      if (q) {
        const haystack = [
          placement.title,
          placement.company.name,
          placement.company.industry,
          placement.department,
          placement.city,
          placement.state,
          ...placement.courses,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "stipend-desc":
          return (b.stipendAmount ?? -1) - (a.stipendAmount ?? -1);
        case "slots-desc":
          return b.slots - a.slots;
        case "deadline":
        default:
          return a.deadline.localeCompare(b.deadline);
      }
    });
  }, [placements, query, state, course, stipend, listing, verifiedOnly, sort]);

  const hasActiveFilters =
    query.trim() !== "" ||
    state !== "any" ||
    course !== "any" ||
    stipend !== "any" ||
    listing !== "all" ||
    verifiedOnly;

  function clearFilters() {
    setQuery("");
    setState("any");
    setCourse("any");
    setStipend("any");
    setListing("all");
    setVerifiedOnly(false);
  }

  return (
    <div>
      <div className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="placement-search" className={labelClasses}>
              Search
            </label>
            <input
              id="placement-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Role, company, city, or course…"
              className={`${inputClasses} mt-1.5`}
            />
          </div>
          <div>
            <label htmlFor="placement-state" className={labelClasses}>
              State
            </label>
            <select
              id="placement-state"
              value={state}
              onChange={(event) => setState(event.target.value)}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="any">All states</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="placement-course" className={labelClasses}>
              Course
            </label>
            <select
              id="placement-course"
              value={course}
              onChange={(event) => setCourse(event.target.value)}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="any">All courses</option>
              {courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="placement-listing-type" className={labelClasses}>
              Listing type
            </label>
            <select
              id="placement-listing-type"
              value={listing}
              onChange={(event) => setListing(event.target.value as ListingFilter)}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="all">All listings</option>
              <option value="placement">Free placements only</option>
              <option value="training">Paid training only</option>
            </select>
          </div>
          <div>
            <label htmlFor="placement-stipend" className={labelClasses}>
              Stipend
            </label>
            <select
              id="placement-stipend"
              value={stipend}
              onChange={(event) => setStipend(event.target.value as StipendFilter)}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="any">Paid or unpaid</option>
              <option value="paid">Paid only</option>
              <option value="unpaid">Unpaid only</option>
            </select>
          </div>
          <div>
            <label htmlFor="placement-sort" className={labelClasses}>
              Sort by
            </label>
            <select
              id="placement-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOrder)}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="deadline">Deadline (soonest first)</option>
              <option value="stipend-desc">Stipend (highest first)</option>
              <option value="slots-desc">Slots (most first)</option>
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 self-end pb-2.5 text-sm font-medium text-neutral-800">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(event) => setVerifiedOnly(event.target.checked)}
              className="h-4 w-4 rounded border-neutral-300 accent-emerald-800"
            />
            Verified organisations only
          </label>
          {hasActiveFilters && (
            <div className="self-end pb-1">
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-emerald-800 hover:text-emerald-900"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="mt-6 text-sm text-neutral-600" role="status">
        {results.length} {results.length === 1 ? "listing" : "listings"} found
        {hasSampleData && <span className="text-neutral-500"> (sample data)</span>}
      </p>

      {results.length > 0 ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {results.map((placement) => (
            <PlacementCard key={placement.id} placement={placement} />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-neutral-900">
            No placements match those filters
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-600">
            Try a different state or course, or clear the filters to see every
            placement.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}

import { io } from "next/cache";
import { connection } from "next/server";
import { seedPlacements } from "./seed-data";
import { createServerSupabaseClient } from "./supabase/server";
import type {
  Placement,
  ListingType,
  PlacementStatus,
  StipendType,
  VerificationStatus,
  WorkMode,
} from "./types";

/**
 * Server-side data layer for public placement pages.
 *
 * Source of truth is the live Supabase project (anon key; RLS only exposes
 * approved, unexpired placements from verified companies). We still filter
 * defensively in the query. When Supabase env vars are absent, or the fetch
 * fails, we fall back to the fictional seed data in lib/seed-data.ts so the
 * app builds and runs offline — the fallback applies the same
 * approved + verified rule, so pending sample listings never render
 * publicly from either source.
 *
 * The chosen source is logged server-side on every fetch
 * ("[placements] source=supabase|seed ...") so it is always visible in
 * dev/production logs which data rendered.
 */

export type PlacementsSource = "supabase" | "seed";

export interface PlacementsResult {
  placements: Placement[];
  source: PlacementsSource;
  /** True when any rendered listing is a fictional sample (seed rows). */
  hasSampleData: boolean;
}

const PLACEMENT_SELECT = `
  id, slug, title, department, description, responsibilities, requirements,
  state, city, work_mode, slots, duration_months, start_window,
  stipend_type, stipend_amount, listing_type, training_fee_amount,
  deadline, status, last_confirmed_at,
  created_at,
  company:companies (
    id, name, slug, industry, state, city, address, website,
    verification_status, verified_at
  ),
  placement_courses ( course )
`;

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  industry: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  website: string | null;
  verification_status: VerificationStatus;
  verified_at: string | null;
}

interface PlacementRow {
  id: string;
  slug: string;
  title: string;
  department: string | null;
  description: string;
  responsibilities: string[] | null;
  requirements: string[] | null;
  state: string;
  city: string;
  work_mode: WorkMode;
  slots: number;
  duration_months: number;
  start_window: string | null;
  stipend_type: StipendType;
  stipend_amount: number | null;
  listing_type: ListingType;
  training_fee_amount: number | null;
  deadline: string;
  status: PlacementStatus;
  last_confirmed_at: string | null;
  created_at: string;
  company: CompanyRow | null;
  placement_courses: { course: string }[] | null;
}

function mapRow(row: PlacementRow): Placement | null {
  if (!row.company) return null;
  const company = row.company;
  return {
    id: row.id,
    slug: row.slug,
    company: {
      id: company.id,
      name: company.name,
      slug: company.slug,
      industry: company.industry ?? "",
      state: company.state ?? row.state,
      city: company.city ?? row.city,
      address: company.address,
      website: company.website,
      verificationStatus: company.verification_status,
      verifiedAt: company.verified_at ? company.verified_at.slice(0, 10) : null,
    },
    title: row.title,
    department: row.department ?? "",
    description: row.description,
    responsibilities: row.responsibilities ?? [],
    requirements: row.requirements ?? [],
    state: row.state,
    city: row.city,
    workMode: row.work_mode,
    slots: row.slots,
    durationMonths: row.duration_months,
    startWindow: row.start_window ?? "",
    stipendType: row.stipend_type,
    stipendAmount: row.stipend_amount,
    listingType: row.listing_type,
    trainingFeeAmount: row.training_fee_amount,
    deadline: row.deadline,
    status: row.status,
    courses: (row.placement_courses ?? []).map((entry) => entry.course).sort(),
    // Seed rows are identified by their description prefix; real listings
    // will not carry it, so sample labelling switches itself off.
    isSample: row.description.trimStart().startsWith("Sample listing."),
    lastConfirmedAt: row.last_confirmed_at ?? row.created_at.slice(0, 10),
  };
}

/** Seed fallback, held to the same public rule as RLS: approved + verified. */
function seedFallback(reason: string): PlacementsResult {
  const placements = seedPlacements
    .filter(
      (placement) =>
        placement.status === "approved" &&
        placement.company.verificationStatus === "verified",
    )
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  console.warn(
    `[placements] source=seed count=${placements.length} (${reason})`,
  );
  return { placements, source: "seed", hasSampleData: placements.length > 0 };
}

export async function getPlacements(): Promise<PlacementsResult> {
  // Per-request data (deadline filter uses today's date): opt out of the
  // prerendered shell under Cache Components. Callers wrap in <Suspense>.
  await io();
  const supabase = createServerSupabaseClient();
  if (!supabase) return seedFallback("Supabase env vars not set");

  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("placements")
    .select(PLACEMENT_SELECT)
    .eq("status", "approved")
    .gte("deadline", today)
    .order("deadline", { ascending: true });

  if (error) {
    return seedFallback(`Supabase fetch failed: ${error.message}`);
  }

  const placements = ((data ?? []) as unknown as PlacementRow[])
    .map(mapRow)
    .filter((placement): placement is Placement => placement !== null)
    // Defensive: RLS already guarantees this, never render anything else.
    .filter(
      (placement) =>
        placement.status === "approved" &&
        placement.company.verificationStatus === "verified",
    );

  console.info(`[placements] source=supabase count=${placements.length}`);
  return {
    placements,
    source: "supabase",
    hasSampleData: placements.some((placement) => placement.isSample),
  };
}

export async function getPlacementBySlug(
  slug: string,
): Promise<Placement | null> {
  await connection();
  const supabase = createServerSupabaseClient();
  if (!supabase) {
    console.warn("[placements] source=seed (Supabase env vars not set)");
    return (
      seedPlacements.find(
        (placement) =>
          placement.slug === slug &&
          placement.status === "approved" &&
          placement.company.verificationStatus === "verified",
      ) ?? null
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("placements")
    .select(PLACEMENT_SELECT)
    .eq("slug", slug)
    .eq("status", "approved")
    .gte("deadline", today)
    .maybeSingle();

  if (error) {
    console.warn(
      `[placements] source=seed (Supabase fetch failed: ${error.message})`,
    );
    return (
      seedPlacements.find(
        (placement) =>
          placement.slug === slug &&
          placement.status === "approved" &&
          placement.company.verificationStatus === "verified",
      ) ?? null
    );
  }

  // Configured and reachable: a missing row means unknown or RLS-hidden
  // (pending/unverified/expired). Return null so the page 404s — never
  // resurrect a hidden listing from the seed fallback.
  if (!data) return null;
  const placement = mapRow(data as unknown as PlacementRow);
  if (
    !placement ||
    placement.status !== "approved" ||
    placement.company.verificationStatus !== "verified"
  ) {
    return null;
  }
  console.info(`[placements] source=supabase slug=${slug}`);
  return placement;
}

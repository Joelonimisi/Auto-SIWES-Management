import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyEmailEvent } from "./email-notify-client";
import type {
  ListingType,
  PlacementStatus,
  StipendType,
  VerificationStatus,
  WorkMode,
} from "./types";

/**
 * Client-side data layer for the company and admin areas (Week 2).
 * Every call runs under RLS with the signed-in user's session:
 *  - company members read/write only their own company and placements;
 *  - admins read/write everything, and every admin action is audit-logged;
 *  - guard triggers reject self-verification and self-approval even if the
 *    UI is bypassed.
 * One migration was needed: 0003 lets a company creator read their own
 * pending company, without which the company_members insert policy's
 * subquery cannot see the new company and onboarding fails under RLS
 * (caught by embedded-Postgres policy tests). Everything else — placement
 * CRUD for members, admin audit-log inserts — was already covered by 0001.
 */

export interface CompanyRecord {
  id: string;
  name: string;
  slug: string;
  industry: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  website: string | null;
  official_email: string | null;
  cac_number: string | null;
  verification_status: VerificationStatus;
  verified_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface CompanyInput {
  name: string;
  industry: string;
  state: string;
  city: string;
  address: string;
  website: string;
  officialEmail: string;
  cacNumber: string;
}

export interface PlacementRecord {
  id: string;
  company_id: string;
  slug: string;
  title: string;
  department: string | null;
  description: string;
  responsibilities: string[];
  requirements: string[];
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
  created_at: string;
  updated_at: string;
  courses: string[];
  company?: Pick<CompanyRecord, "id" | "name" | "verification_status"> | null;
}

export interface PlacementInput {
  title: string;
  department: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  state: string;
  city: string;
  workMode: WorkMode;
  slots: number;
  durationMonths: number;
  startWindow: string;
  stipendType: StipendType;
  stipendAmount: number | null;
  listingType: ListingType;
  trainingFeeAmount: number | null;
  deadline: string;
  courses: string[];
}

const COMPANY_COLUMNS =
  "id, name, slug, industry, state, city, address, website, official_email, cac_number, verification_status, verified_at, created_by, created_at";

const PLACEMENT_COLUMNS =
  "id, company_id, slug, title, department, description, responsibilities, requirements, state, city, work_mode, slots, duration_months, start_window, stipend_type, stipend_amount, listing_type, training_fee_amount, deadline, status, created_at, updated_at, placement_courses ( course )";

type PlacementRow = Omit<PlacementRecord, "courses" | "company"> & {
  placement_courses: { course: string }[] | null;
  company?: PlacementRecord["company"];
};

function mapPlacement(row: PlacementRow): PlacementRecord {
  const { placement_courses, ...rest } = row;
  return {
    ...rest,
    responsibilities: row.responsibilities ?? [],
    requirements: row.requirements ?? [],
    courses: (placement_courses ?? []).map((entry) => entry.course).sort(),
  };
}

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "listing";
}

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 7);
}

function friendlyError(message: string): string {
  if (message.includes("duplicate key") || message.includes("23505")) {
    return "That name is already taken. Try a slightly different name.";
  }
  if (message.toLowerCase().includes("row-level security")) {
    return "You do not have permission to do that. If this looks wrong, log out and back in, then try again.";
  }
  return message;
}

/** The company the signed-in user belongs to (first membership), if any. */
export async function getMyCompany(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{ company: CompanyRecord | null; memberRole: string | null; error: string | null }> {
  const { data: memberships, error: memberError } = await supabase
    .from("company_members")
    .select("company_id, member_role, created_at")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: true });
  if (memberError) return { company: null, memberRole: null, error: memberError.message };
  if (!memberships || memberships.length === 0) {
    return { company: null, memberRole: null, error: null };
  }
  const membership = memberships[0];
  const { data: company, error } = await supabase
    .from("companies")
    .select(COMPANY_COLUMNS)
    .eq("id", membership.company_id)
    .maybeSingle();
  if (error) return { company: null, memberRole: null, error: error.message };
  return {
    company: (company as CompanyRecord | null) ?? null,
    memberRole: membership.member_role,
    error: null,
  };
}

/**
 * Register a company (verification_status='pending') and join it as owner.
 *
 * The id is generated client-side and the insert does not use RETURNING,
 * so onboarding also works if 0003 has not been applied yet for the read
 * path — but the membership insert itself needs 0003. Slug collisions
 * (23505) retry with a suffix.
 */
export async function createCompany(
  supabase: SupabaseClient,
  profileId: string,
  input: CompanyInput,
): Promise<{ company: CompanyRecord | null; error: string | null }> {
  const baseSlug = slugify(input.name);
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${randomSuffix()}`;
    const id = crypto.randomUUID();
    const { error } = await supabase.from("companies").insert({
      id,
      name: input.name.trim(),
      slug,
      industry: input.industry.trim() || null,
      state: input.state || null,
      city: input.city.trim() || null,
      address: input.address.trim() || null,
      website: input.website.trim() || null,
      official_email: input.officialEmail.trim() || null,
      cac_number: input.cacNumber.trim() || null,
      verification_status: "pending",
      created_by: profileId,
    });
    if (error) {
      lastError = error.message;
      if (error.code === "23505") continue; // slug taken — retry suffixed
      return { company: null, error: friendlyError(error.message) };
    }

    const { error: memberError } = await supabase
      .from("company_members")
      .insert({ company_id: id, profile_id: profileId, member_role: "owner" });
    if (memberError) {
      return {
        company: null,
        error: `Company created, but joining it failed (${memberError.message}). Email support@siwesmanager.cv with company id ${id}.`,
      };
    }

    const { company, error: readError } = await getMyCompany(supabase, profileId);
    if (readError || !company) {
      return {
        company: null,
        error: readError ?? "Company created but could not be loaded. Refresh the page.",
      };
    }
    return { company, error: null };
  }
  return { company: null, error: friendlyError(lastError ?? "Could not create the company.") };
}

/** Edit non-verification company fields. Guard trigger blocks the rest. */
export async function updateCompany(
  supabase: SupabaseClient,
  companyId: string,
  input: CompanyInput,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("companies")
    .update({
      name: input.name.trim(),
      industry: input.industry.trim() || null,
      state: input.state || null,
      city: input.city.trim() || null,
      address: input.address.trim() || null,
      website: input.website.trim() || null,
      official_email: input.officialEmail.trim() || null,
      cac_number: input.cacNumber.trim() || null,
    })
    .eq("id", companyId);
  return { error: error ? friendlyError(error.message) : null };
}

export async function listCompanyPlacements(
  supabase: SupabaseClient,
  companyId: string,
): Promise<{ placements: PlacementRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from("placements")
    .select(PLACEMENT_COLUMNS)
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });
  if (error) return { placements: [], error: error.message };
  return {
    placements: ((data ?? []) as unknown as PlacementRow[]).map(mapPlacement),
    error: null,
  };
}

export async function getPlacementForEdit(
  supabase: SupabaseClient,
  placementId: string,
): Promise<{ placement: PlacementRecord | null; error: string | null }> {
  const { data, error } = await supabase
    .from("placements")
    .select(PLACEMENT_COLUMNS)
    .eq("id", placementId)
    .maybeSingle();
  if (error) return { placement: null, error: error.message };
  if (!data) return { placement: null, error: null };
  return { placement: mapPlacement(data as unknown as PlacementRow), error: null };
}

async function syncCourses(
  supabase: SupabaseClient,
  placementId: string,
  courses: string[],
): Promise<string | null> {
  const unique = [...new Set(courses.map((c) => c.trim()).filter(Boolean))];
  const { error: deleteError } = await supabase
    .from("placement_courses")
    .delete()
    .eq("placement_id", placementId);
  if (deleteError) return deleteError.message;
  if (unique.length === 0) return null;
  const { error } = await supabase
    .from("placement_courses")
    .insert(unique.map((course) => ({ placement_id: placementId, course })));
  return error ? error.message : null;
}

function placementRow(input: PlacementInput) {
  return {
    title: input.title.trim(),
    department: input.department.trim() || null,
    description: input.description.trim(),
    responsibilities: input.responsibilities,
    requirements: input.requirements,
    state: input.state,
    city: input.city.trim(),
    work_mode: input.workMode,
    slots: input.slots,
    duration_months: input.durationMonths,
    start_window: input.startWindow.trim() || null,
    stipend_type: input.stipendType,
    stipend_amount: input.stipendType === "paid" ? input.stipendAmount : null,
    listing_type: input.listingType,
    // Fee only for training; placements never carry one (DB check in 0006).
    training_fee_amount:
      input.listingType === "training" ? input.trainingFeeAmount : null,
    deadline: input.deadline,
  };
}

export async function createPlacement(
  supabase: SupabaseClient,
  company: Pick<CompanyRecord, "id" | "name">,
  input: PlacementInput,
  status: Extract<PlacementStatus, "draft" | "pending_review">,
): Promise<{ placementId: string | null; error: string | null }> {
  const baseSlug = slugify(`${input.title} ${company.name}`);
  let lastError: string | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${randomSuffix()}`;
    const id = crypto.randomUUID();
    const { error } = await supabase.from("placements").insert({
      id,
      company_id: company.id,
      slug,
      status,
      ...placementRow(input),
    });
    if (error) {
      lastError = error.message;
      if (error.code === "23505") continue;
      return { placementId: null, error: friendlyError(error.message) };
    }
    const courseError = await syncCourses(supabase, id, input.courses);
    if (courseError) {
      return {
        placementId: id,
        error: `Placement saved, but courses failed to save (${courseError}). Edit it to retry.`,
      };
    }
    return { placementId: id, error: null };
  }
  return { placementId: null, error: friendlyError(lastError ?? "Could not save the placement.") };
}

export async function updatePlacement(
  supabase: SupabaseClient,
  placementId: string,
  input: PlacementInput,
  status: PlacementStatus,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("placements")
    .update({ ...placementRow(input), status })
    .eq("id", placementId);
  if (error) return { error: friendlyError(error.message) };
  const courseError = await syncCourses(supabase, placementId, input.courses);
  return { error: courseError };
}

/** Status-only transition (submit for review, close, reopen as draft). */
export async function setPlacementStatus(
  supabase: SupabaseClient,
  placementId: string,
  status: PlacementStatus,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("placements")
    .update({ status })
    .eq("id", placementId);
  return { error: error ? friendlyError(error.message) : null };
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export interface AdminOverview {
  companies: CompanyRecord[];
  placements: PlacementRecord[];
  error: string | null;
}

export async function getAdminOverview(
  supabase: SupabaseClient,
): Promise<AdminOverview> {
  const [companiesResult, placementsResult] = await Promise.all([
    supabase
      .from("companies")
      .select(COMPANY_COLUMNS)
      .order("created_at", { ascending: false }),
    supabase
      .from("placements")
      .select(
        `${PLACEMENT_COLUMNS}, company:companies ( id, name, verification_status )`,
      )
      .order("created_at", { ascending: false }),
  ]);
  const error = companiesResult.error?.message ?? placementsResult.error?.message ?? null;
  return {
    companies: (companiesResult.data ?? []) as CompanyRecord[],
    placements: ((placementsResult.data ?? []) as unknown as PlacementRow[]).map(
      mapPlacement,
    ),
    error,
  };
}

export async function writeAuditLog(
  supabase: SupabaseClient,
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, unknown>,
): Promise<string | null> {
  const { error } = await supabase.from("admin_audit_log").insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
  });
  return error ? error.message : null;
}

export async function adminSetCompanyVerification(
  supabase: SupabaseClient,
  adminId: string,
  company: CompanyRecord,
  status: Extract<VerificationStatus, "verified" | "rejected" | "suspended" | "pending">,
  reason: string,
): Promise<{ error: string | null; auditError: string | null }> {
  const { error } = await supabase
    .from("companies")
    .update({
      verification_status: status,
      verified_at: status === "verified" ? new Date().toISOString() : null,
    })
    .eq("id", company.id);
  if (error) return { error: friendlyError(error.message), auditError: null };
  const auditError = await writeAuditLog(
    supabase,
    adminId,
    `company.${status}`,
    "company",
    company.id,
    { name: company.name, from: company.verification_status, to: status, reason: reason || null },
  );
  if (status === "verified") {
    // Best-effort email to the company (no-op until Resend is configured).
    void notifyEmailEvent(supabase, {
      type: "company_verified",
      companyId: company.id,
    });
  }
  return { error: null, auditError };
}

export async function adminSetPlacementStatus(
  supabase: SupabaseClient,
  adminId: string,
  placement: PlacementRecord,
  status: Extract<PlacementStatus, "approved" | "rejected" | "closed">,
  reason: string,
): Promise<{ error: string | null; auditError: string | null }> {
  const { error } = await supabase
    .from("placements")
    .update({ status })
    .eq("id", placement.id);
  if (error) return { error: friendlyError(error.message), auditError: null };
  const auditError = await writeAuditLog(
    supabase,
    adminId,
    `placement.${status}`,
    "placement",
    placement.id,
    {
      title: placement.title,
      company: placement.company?.name ?? null,
      from: placement.status,
      to: status,
      reason: reason || null,
    },
  );
  if (status === "approved") {
    // Best-effort email to the company (no-op until Resend is configured).
    void notifyEmailEvent(supabase, {
      type: "placement_approved",
      placementId: placement.id,
    });
  }
  return { error: null, auditError };
}

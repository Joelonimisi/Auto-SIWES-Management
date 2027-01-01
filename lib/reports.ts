import type { SupabaseClient } from "@supabase/supabase-js";
import { writeAuditLog } from "./company";
import type {
  ListingType,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  VerificationStatus,
} from "./types";

/**
 * Reporting + moderation data layer (Week 4). Everything runs under RLS:
 *  - any signed-in user can insert a report as themselves (0001 + 0005);
 *  - only the reporter and admins can read reports, only admins update them;
 *  - migration 0005 adds one open report per reporter per target, so the
 *    queue cannot be flooded by one account (different reporters reporting
 *    the same target is allowed and is a useful signal).
 * Admin actions resolve the report and write admin_audit_log, like the
 * Week 2 approval actions.
 */

export interface ReportRecord {
  id: string;
  reporter_id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
  /** Enriched for the admin queue. */
  reporterName: string;
  targetName: string;
  targetSlug: string | null;
  /** For placement targets: the owning company (for suspend action). */
  companyId: string | null;
  companyName: string | null;
  companyStatus: VerificationStatus | null;
  placementStatus: string | null;
  listingType: ListingType | null;
  trainingFeeAmount: number | null;
}

const REPORT_COLUMNS =
  "id, reporter_id, target_type, target_id, reason, details, status, created_at, updated_at";

type ReportRow = Omit<
  ReportRecord,
  | "reporterName"
  | "targetName"
  | "targetSlug"
  | "companyId"
  | "companyName"
  | "companyStatus"
  | "placementStatus"
  | "listingType"
  | "trainingFeeAmount"
>;

export async function submitReport(
  supabase: SupabaseClient,
  reporterId: string,
  targetType: ReportTargetType,
  targetId: string,
  reason: ReportReason,
  details: string,
): Promise<{ error: string | null; alreadyReported: boolean }> {
  const trimmed = details.trim().slice(0, 2000);
  const { error } = await supabase.from("reports").insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    reason,
    details: trimmed || null,
    status: "open",
  });
  if (!error) return { error: null, alreadyReported: false };
  if (error.code === "23505") {
    return {
      error:
        "You already have an open report on this. The admin team will review it — you do not need to report again.",
      alreadyReported: true,
    };
  }
  if (error.message.toLowerCase().includes("row-level security")) {
    return {
      error: "You need to be signed in to report. Log in and try again.",
      alreadyReported: false,
    };
  }
  return { error: error.message, alreadyReported: false };
}

/** Has this user already got an open report on the target? */
export async function getMyOpenReport(
  supabase: SupabaseClient,
  reporterId: string,
  targetType: ReportTargetType,
  targetId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("reports")
    .select("id")
    .eq("reporter_id", reporterId)
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .in("status", ["open", "reviewing"])
    .maybeSingle();
  return Boolean(data);
}

/**
 * Admin queue: open + reviewing reports, fee-demand reports first, then
 * oldest first (longest waiting). Enriched with reporter/target names.
 */
export async function listOpenReports(
  supabase: SupabaseClient,
): Promise<{ reports: ReportRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from("reports")
    .select(REPORT_COLUMNS)
    .in("status", ["open", "reviewing"])
    .order("created_at", { ascending: true });
  if (error) return { reports: [], error: error.message };
  const rows = (data ?? []) as ReportRow[];
  if (rows.length === 0) return { reports: [], error: null };

  const placementIds = rows
    .filter((row) => row.target_type === "placement")
    .map((row) => row.target_id);
  const companyIds = rows
    .filter((row) => row.target_type === "company")
    .map((row) => row.target_id);
  const reporterIds = [...new Set(rows.map((row) => row.reporter_id))];

  const [placementsResult, companiesResult, reportersResult] = await Promise.all([
    placementIds.length
      ? supabase
          .from("placements")
          .select(
            "id, title, slug, status, listing_type, training_fee_amount, company_id, company:companies ( id, name, verification_status )",
          )
          .in("id", placementIds)
      : Promise.resolve({ data: [], error: null }),
    companyIds.length
      ? supabase
          .from("companies")
          .select("id, name, slug, verification_status")
          .in("id", companyIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from("profiles").select("id, full_name").in("id", reporterIds),
  ]);

  type PlacementLite = {
    id: string;
    title: string;
    slug: string;
    status: string;
    listing_type: ListingType;
    training_fee_amount: number | null;
    company_id: string;
    company: { id: string; name: string; verification_status: VerificationStatus } | null;
  };
  type CompanyLite = {
    id: string;
    name: string;
    slug: string;
    verification_status: VerificationStatus;
  };

  const placementsById = new Map(
    ((placementsResult.data ?? []) as unknown as PlacementLite[]).map((p) => [p.id, p]),
  );
  const companiesById = new Map(
    ((companiesResult.data ?? []) as CompanyLite[]).map((c) => [c.id, c]),
  );
  const reportersById = new Map(
    ((reportersResult.data ?? []) as { id: string; full_name: string }[]).map((p) => [
      p.id,
      p.full_name,
    ]),
  );

  const reports = rows.map((row): ReportRecord => {
    const placement =
      row.target_type === "placement" ? placementsById.get(row.target_id) : undefined;
    const company =
      row.target_type === "company" ? companiesById.get(row.target_id) : undefined;
    return {
      ...row,
      reporterName: reportersById.get(row.reporter_id) ?? "Unknown user",
      targetName:
        placement?.title ?? company?.name ?? "(deleted target)",
      targetSlug: placement?.slug ?? company?.slug ?? null,
      companyId: placement?.company_id ?? company?.id ?? null,
      companyName: placement?.company?.name ?? company?.name ?? null,
      companyStatus:
        placement?.company?.verification_status ?? company?.verification_status ?? null,
      placementStatus: placement?.status ?? null,
      listingType: placement?.listing_type ?? null,
      trainingFeeAmount: placement?.training_fee_amount ?? null,
    };
  });

  // Fee-demand reports first (hard-rule violation), then oldest waiting.
  reports.sort((a, b) => {
    const feeRank = (r: ReportRecord) => (r.reason === "asked_for_fee" ? 0 : 1);
    return feeRank(a) - feeRank(b) || a.created_at.localeCompare(b.created_at);
  });

  return { reports, error: null };
}

export type ReportAction = "dismiss" | "close_placement" | "suspend_company";

/**
 * Resolve a report with a moderation action. The target change happens
 * first, then the report is marked resolved/dismissed, then the audit log
 * is written. If the target change fails, the report stays open.
 */
export async function adminResolveReport(
  supabase: SupabaseClient,
  adminId: string,
  report: ReportRecord,
  action: ReportAction,
  note: string,
): Promise<{ error: string | null; auditError: string | null }> {
  if (action === "close_placement") {
    if (report.target_type !== "placement") {
      return { error: "This report targets a company, not a placement.", auditError: null };
    }
    const { error } = await supabase
      .from("placements")
      .update({ status: "closed" })
      .eq("id", report.target_id);
    if (error) return { error: error.message, auditError: null };
  }

  if (action === "suspend_company") {
    const companyId =
      report.target_type === "company" ? report.target_id : report.companyId;
    if (!companyId) {
      return { error: "Could not find the company for this report.", auditError: null };
    }
    const { error } = await supabase
      .from("companies")
      .update({ verification_status: "suspended", verified_at: null })
      .eq("id", companyId);
    if (error) return { error: error.message, auditError: null };
  }

  const nextStatus: ReportStatus = action === "dismiss" ? "dismissed" : "resolved";
  const { error: reportError } = await supabase
    .from("reports")
    .update({ status: nextStatus })
    .eq("id", report.id);
  if (reportError) return { error: reportError.message, auditError: null };

  const auditError = await writeAuditLog(
    supabase,
    adminId,
    `report.${action}`,
    report.target_type,
    report.target_id,
    {
      report_id: report.id,
      reason: report.reason,
      target_name: report.targetName,
      company: report.companyName,
      note: note.trim() || null,
    },
  );
  return { error: null, auditError };
}

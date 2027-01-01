import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isEmailConfigured, sendEmail, siteUrl } from "@/lib/email/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";
import { APPLICATION_STATUS_LABELS, type ApplicationStatus } from "@/lib/types";

/**
 * Email notification trigger (Week 4).
 *
 * Mutations happen client-side under RLS; after one succeeds the client
 * POSTs { type, ...Id } here with its Supabase JWT. This route NEVER trusts
 * client-supplied recipients or content. It:
 *   1. no-ops (200 {skipped}) unless RESEND_API_KEY + EMAIL_FROM +
 *      SUPABASE_SERVICE_ROLE_KEY are all set server-side;
 *   2. verifies the caller's JWT with Supabase Auth;
 *   3. re-reads the row with the service-role client and checks the caller
 *      is actually a party to the event (the student, a company member, or
 *      an admin, depending on type);
 *   4. requires the triggering change to be fresh (last 15 minutes), so a
 *      replayed or spammed call cannot re-send old notifications;
 *   5. derives recipient + content entirely server-side and sends via
 *      Resend. Recipient emails come from Supabase Auth (students) or the
 *      company's official email / creator account (companies).
 */

const FRESHNESS_MS = 15 * 60 * 1000;

type NotifyEvent =
  | { type: "application_submitted"; applicationId: string }
  | { type: "application_status_changed"; applicationId: string }
  | { type: "company_verified"; companyId: string }
  | { type: "placement_approved"; placementId: string };

function parseEvent(body: unknown): NotifyEvent | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const id = (key: string) =>
    typeof record[key] === "string" && record[key].length >= 32
      ? (record[key] as string)
      : null;
  switch (record.type) {
    case "application_submitted":
    case "application_status_changed": {
      const applicationId = id("applicationId");
      return applicationId ? { type: record.type, applicationId } : null;
    }
    case "company_verified": {
      const companyId = id("companyId");
      return companyId ? { type: record.type, companyId } : null;
    }
    case "placement_approved": {
      const placementId = id("placementId");
      return placementId ? { type: record.type, placementId } : null;
    }
    default:
      return null;
  }
}

function isFresh(timestamp: string | null | undefined): boolean {
  if (!timestamp) return false;
  const age = Date.now() - new Date(timestamp).getTime();
  return age >= -60_000 && age <= FRESHNESS_MS;
}

async function emailForUser(
  service: SupabaseClient,
  userId: string | null,
): Promise<string | null> {
  if (!userId) return null;
  const { data, error } = await service.auth.admin.getUserById(userId);
  if (error) return null;
  return data.user?.email ?? null;
}

async function isAdmin(service: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await service
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  return data?.role === "admin";
}

async function isCompanyMember(
  service: SupabaseClient,
  companyId: string,
  userId: string,
): Promise<boolean> {
  const { data } = await service
    .from("company_members")
    .select("profile_id")
    .eq("company_id", companyId)
    .eq("profile_id", userId)
    .maybeSingle();
  return Boolean(data);
}

interface CompanyLite {
  id: string;
  name: string;
  official_email: string | null;
  created_by: string | null;
  verification_status: string;
  verified_at: string | null;
}

async function companyRecipient(
  service: SupabaseClient,
  company: CompanyLite,
): Promise<string | null> {
  if (company.official_email) return company.official_email;
  return emailForUser(service, company.created_by);
}

export async function POST(request: Request) {
  const service = createServiceRoleClient();
  if (!isEmailConfigured() || !service) {
    return Response.json({ skipped: true, reason: "email not configured" });
  }

  const event = parseEvent(await request.json().catch(() => null));
  if (!event) {
    return Response.json({ error: "Invalid event" }, { status: 400 });
  }

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) {
    return Response.json({ error: "Missing token" }, { status: 401 });
  }
  const anon = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
  const {
    data: { user },
    error: userError,
  } = await anon.auth.getUser(token);
  if (userError || !user) {
    return Response.json({ error: "Invalid token" }, { status: 401 });
  }
  const callerId = user.id;
  const base = siteUrl();

  try {
    if (
      event.type === "application_submitted" ||
      event.type === "application_status_changed"
    ) {
      const { data: application } = await service
        .from("applications")
        .select(
          `id, student_id, status, submitted_at,
           placement:placements ( id, title, slug, company_id,
             company:companies ( id, name, official_email, created_by, verification_status, verified_at ) )`,
        )
        .eq("id", event.applicationId)
        .maybeSingle();
      if (!application) {
        return Response.json({ error: "Application not found" }, { status: 404 });
      }
      const placement = application.placement as unknown as {
        id: string;
        title: string;
        slug: string;
        company_id: string;
        company: CompanyLite;
      };
      const { data: studentProfile } = await service
        .from("profiles")
        .select("full_name")
        .eq("id", application.student_id)
        .maybeSingle();
      const studentName = studentProfile?.full_name ?? "A student";

      if (event.type === "application_submitted") {
        if (callerId !== application.student_id) {
          return Response.json({ error: "Not your application" }, { status: 403 });
        }
        if (!isFresh(application.submitted_at)) {
          return Response.json({ skipped: true, reason: "stale event" });
        }
        const to = await companyRecipient(service, placement.company);
        if (!to) return Response.json({ skipped: true, reason: "no recipient" });
        const result = await sendEmail({
          to,
          subject: `New SIWES application: ${placement.title}`,
          text: `Hello ${placement.company.name},\n\n${studentName} just applied for "${placement.title}" on SIWES Manager.\n\nReview the application, open their documents, and update their status from your company dashboard.`,
          cta: { label: "Review applicants", url: `${base}/company/applicants` },
        });
        return Response.json(result);
      }

      // application_status_changed: caller must be a company member or admin.
      const [member, admin] = await Promise.all([
        isCompanyMember(service, placement.company_id, callerId),
        isAdmin(service, callerId),
      ]);
      if (!member && !admin) {
        return Response.json({ error: "Not a party to this application" }, { status: 403 });
      }
      const { data: latestEvent } = await service
        .from("application_events")
        .select("to_status, note, created_at")
        .eq("application_id", application.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!latestEvent || !isFresh(latestEvent.created_at)) {
        return Response.json({ skipped: true, reason: "stale event" });
      }
      const to = await emailForUser(service, application.student_id);
      if (!to) return Response.json({ skipped: true, reason: "no recipient" });
      const statusLabel =
        APPLICATION_STATUS_LABELS[application.status as ApplicationStatus] ??
        application.status;
      const note = latestEvent.note
        ? `\n\nNote from ${placement.company.name}: "${latestEvent.note}"`
        : "";
      const result = await sendEmail({
        to,
        subject: `Application update: ${statusLabel} — ${placement.title}`,
        text: `Hello ${studentName},\n\nYour application for "${placement.title}" at ${placement.company.name} is now: ${statusLabel}.${note}\n\nSee the full timeline in your application tracker.`,
        cta: { label: "Open my tracker", url: `${base}/dashboard/applications` },
      });
      return Response.json(result);
    }

    if (event.type === "company_verified") {
      if (!(await isAdmin(service, callerId))) {
        return Response.json({ error: "Admin only" }, { status: 403 });
      }
      const { data: company } = await service
        .from("companies")
        .select("id, name, official_email, created_by, verification_status, verified_at")
        .eq("id", event.companyId)
        .maybeSingle();
      if (!company) {
        return Response.json({ error: "Company not found" }, { status: 404 });
      }
      if (company.verification_status !== "verified" || !isFresh(company.verified_at)) {
        return Response.json({ skipped: true, reason: "stale or not verified" });
      }
      const to = await companyRecipient(service, company as CompanyLite);
      if (!to) return Response.json({ skipped: true, reason: "no recipient" });
      const result = await sendEmail({
        to,
        subject: `${company.name} is verified on SIWES Manager`,
        text: `Hello ${company.name},\n\nYour organisation has been verified. You can now post SIWES placements; each listing is reviewed by an admin before it goes public.\n\nReminder: students never pay for placement on this platform. Paid training must be listed as such with its total fee upfront and no extra charges; any other fee demand means removal and suspension.`,
        cta: { label: "Open company dashboard", url: `${base}/company/dashboard` },
      });
      return Response.json(result);
    }

    // placement_approved
    if (!(await isAdmin(service, callerId))) {
      return Response.json({ error: "Admin only" }, { status: 403 });
    }
    const { data: placement } = await service
      .from("placements")
      .select(
        `id, title, slug, status, updated_at,
         company:companies ( id, name, official_email, created_by, verification_status, verified_at )`,
      )
      .eq("id", event.placementId)
      .maybeSingle();
    if (!placement) {
      return Response.json({ error: "Placement not found" }, { status: 404 });
    }
    if (placement.status !== "approved" || !isFresh(placement.updated_at)) {
      return Response.json({ skipped: true, reason: "stale or not approved" });
    }
    const company = placement.company as unknown as CompanyLite;
    const to = await companyRecipient(service, company);
    if (!to) return Response.json({ skipped: true, reason: "no recipient" });
    const result = await sendEmail({
      to,
      subject: `Your placement is live: ${placement.title}`,
      text: `Hello ${company.name},\n\n"${placement.title}" has been approved and is now public on SIWES Manager. Students can apply until the deadline you set.\n\nNew applications will appear under Applicants in your dashboard.`,
      cta: { label: "View listing", url: `${base}/placements/${placement.slug}` },
    });
    return Response.json(result);
  } catch (error) {
    console.error("[email] notify route failed", error);
    return Response.json({ error: "Notification failed" }, { status: 500 });
  }
}

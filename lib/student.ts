import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyEmailEvent } from "./email-notify-client";
import type {
  ApplicationStatus,
  DocumentType,
  ListingType,
  Placement,
} from "./types";

/**
 * Client-side data layer for the student area (Week 3). Every call runs
 * under RLS with the signed-in student's session: students only ever see
 * their own profile, documents, saved placements, applications and
 * notifications. Timeline events + notifications are created by the
 * database triggers in supabase/migrations/0004_week3.sql — the client
 * never inserts them, so they cannot be forgotten or forged.
 *
 * Apply rules (decided Week 3, documented in README): profile basics
 * (school, course, level) are required before applying, and a CV document
 * must be attached. The school placement letter is strongly recommended
 * but not blocking — many schools issue it late. Sample listings can
 * never be applied to (UI block + database guard trigger in 0004).
 */

export const DOCUMENT_BUCKET = "student-documents";
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB
export const ACCEPTED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
];

export interface StudentProfileRecord {
  profile_id: string;
  school: string | null;
  course: string | null;
  level: string | null;
  skills: string[];
  preferred_states: string[];
  preferred_duration_months: number | null;
}

export interface StudentProfileInput {
  fullName: string;
  phone: string;
  school: string;
  course: string;
  level: string;
  skills: string[];
  preferredStates: string[];
  preferredDurationMonths: number | null;
}

export interface DocumentRecord {
  id: string;
  student_id: string;
  doc_type: DocumentType;
  storage_path: string;
  file_name: string;
  uploaded_at: string;
  /** True when attached to at least one application (cannot be deleted). */
  attached: boolean;
}

export interface ApplicationRecord {
  id: string;
  placement_id: string;
  student_id: string;
  status: ApplicationStatus;
  cover_note: string | null;
  submitted_at: string;
  updated_at: string;
  placement: {
    id: string;
    slug: string;
    title: string;
    city: string;
    state: string;
    deadline: string;
    status: string;
    listing_type: ListingType;
    training_fee_amount: number | null;
    company: { id: string; name: string } | null;
  } | null;
  events: ApplicationEventRecord[];
  documentIds: string[];
}

export interface ApplicationEventRecord {
  id: string;
  application_id: string;
  from_status: ApplicationStatus | null;
  to_status: ApplicationStatus;
  note: string | null;
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  profile_id: string;
  type: string;
  payload: {
    title?: string;
    message?: string;
    href?: string;
    application_id?: string;
    placement_id?: string;
    status?: string;
  };
  read_at: string | null;
  created_at: string;
}

function friendlyError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("row-level security")) {
    return "You do not have permission to do that. If this looks wrong, log out and back in, then try again.";
  }
  if (lower.includes("sample listings")) {
    return "This is a sample listing — it is fictional, so applications are not accepted for it.";
  }
  return message;
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export async function getStudentProfile(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{
  profile: { full_name: string; phone: string | null } | null;
  student: StudentProfileRecord | null;
  error: string | null;
}> {
  const [profileResult, studentResult] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", profileId).maybeSingle(),
    supabase
      .from("student_profiles")
      .select("profile_id, school, course, level, skills, preferred_states, preferred_duration_months")
      .eq("profile_id", profileId)
      .maybeSingle(),
  ]);
  const error = profileResult.error?.message ?? studentResult.error?.message ?? null;
  return {
    profile: profileResult.data ?? null,
    student: (studentResult.data as StudentProfileRecord | null) ?? null,
    error,
  };
}

export async function saveStudentProfile(
  supabase: SupabaseClient,
  profileId: string,
  input: StudentProfileInput,
): Promise<{ error: string | null }> {
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: input.fullName.trim(), phone: input.phone.trim() || null })
    .eq("id", profileId);
  if (profileError) return { error: friendlyError(profileError.message) };

  const { error } = await supabase.from("student_profiles").upsert(
    {
      profile_id: profileId,
      school: input.school.trim() || null,
      course: input.course.trim() || null,
      level: input.level || null,
      skills: input.skills,
      preferred_states: input.preferredStates,
      preferred_duration_months: input.preferredDurationMonths,
    },
    { onConflict: "profile_id" },
  );
  return { error: error ? friendlyError(error.message) : null };
}

/** 0–100 completeness across the fields companies actually look at. */
export function profileCompleteness(
  profile: { full_name: string; phone: string | null } | null,
  student: StudentProfileRecord | null,
  documents: DocumentRecord[],
): { percent: number; missing: string[] } {
  const checks: { label: string; done: boolean }[] = [
    { label: "Full name", done: Boolean(profile?.full_name?.trim()) },
    { label: "Phone number", done: Boolean(profile?.phone?.trim()) },
    { label: "School", done: Boolean(student?.school?.trim()) },
    { label: "Course", done: Boolean(student?.course?.trim()) },
    { label: "Level", done: Boolean(student?.level?.trim()) },
    { label: "Preferred states", done: (student?.preferred_states?.length ?? 0) > 0 },
    { label: "Preferred duration", done: student?.preferred_duration_months != null },
    { label: "CV uploaded", done: documents.some((d) => d.doc_type === "cv") },
    {
      label: "School placement letter uploaded",
      done: documents.some((d) => d.doc_type === "placement_letter"),
    },
  ];
  const done = checks.filter((c) => c.done).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter((c) => !c.done).map((c) => c.label),
  };
}

/** Basics required before applying: school + course + level. */
export function hasProfileBasics(student: StudentProfileRecord | null): boolean {
  return Boolean(student?.school?.trim() && student?.course?.trim() && student?.level?.trim());
}

// ---------------------------------------------------------------------------
// Document vault
// ---------------------------------------------------------------------------

export async function listMyDocuments(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{ documents: DocumentRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from("documents")
    .select("id, student_id, doc_type, storage_path, file_name, uploaded_at")
    .eq("student_id", profileId)
    .order("uploaded_at", { ascending: false });
  if (error) return { documents: [], error: error.message };
  const documents = (data ?? []) as Omit<DocumentRecord, "attached">[];
  if (documents.length === 0) return { documents: [], error: null };

  const { data: attachments } = await supabase
    .from("application_documents")
    .select("document_id")
    .in("document_id", documents.map((d) => d.id));
  const attachedIds = new Set((attachments ?? []).map((a) => a.document_id));
  return {
    documents: documents.map((d) => ({ ...d, attached: attachedIds.has(d.id) })),
    error: null,
  };
}

export function validateDocumentFile(file: File): string | null {
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_DOCUMENT_BYTES) {
    return `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is 5 MB — compress the PDF or photo and try again.`;
  }
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const allowedExtensions = ["pdf", "png", "jpg", "jpeg", "webp"];
  if (!ACCEPTED_DOCUMENT_TYPES.includes(file.type) && !allowedExtensions.includes(extension)) {
    return "Only PDF or image files (PNG, JPG, WebP) are accepted.";
  }
  return null;
}

export async function uploadDocument(
  supabase: SupabaseClient,
  profileId: string,
  docType: DocumentType,
  file: File,
): Promise<{ document: DocumentRecord | null; error: string | null }> {
  const validationError = validateDocumentFile(file);
  if (validationError) return { document: null, error: validationError };

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
  const storagePath = `${profileId}/${docType}-${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(storagePath, file, { contentType: file.type || undefined, upsert: false });
  if (uploadError) return { document: null, error: friendlyError(uploadError.message) };

  const { data, error } = await supabase
    .from("documents")
    .insert({
      student_id: profileId,
      doc_type: docType,
      storage_path: storagePath,
      file_name: file.name,
    })
    .select("id, student_id, doc_type, storage_path, file_name, uploaded_at")
    .single();
  if (error) {
    // Roll back the orphaned file so storage and the table stay in sync.
    await supabase.storage.from(DOCUMENT_BUCKET).remove([storagePath]);
    return { document: null, error: friendlyError(error.message) };
  }
  return { document: { ...(data as Omit<DocumentRecord, "attached">), attached: false }, error: null };
}

export async function deleteDocument(
  supabase: SupabaseClient,
  document: DocumentRecord,
): Promise<{ error: string | null }> {
  if (document.attached) {
    return {
      error:
        "This document is attached to an application and cannot be deleted. Upload a replacement instead.",
    };
  }
  const { error: storageError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .remove([document.storage_path]);
  if (storageError) return { error: friendlyError(storageError.message) };
  const { error } = await supabase.from("documents").delete().eq("id", document.id);
  return { error: error ? friendlyError(error.message) : null };
}

/** Short-lived signed URL. Works for the owner, and (after 0004) for a
 *  company member when the document is attached to their application. */
export async function getDocumentSignedUrl(
  supabase: SupabaseClient,
  storagePath: string,
): Promise<{ url: string | null; error: string | null }> {
  const { data, error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .createSignedUrl(storagePath, 600);
  if (error) return { url: null, error: friendlyError(error.message) };
  return { url: data.signedUrl, error: null };
}

// ---------------------------------------------------------------------------
// Saved placements
// ---------------------------------------------------------------------------

export async function getSavedPlacementIds(
  supabase: SupabaseClient,
  profileId: string,
): Promise<Set<string>> {
  const { data } = await supabase
    .from("saved_placements")
    .select("placement_id")
    .eq("student_id", profileId);
  return new Set((data ?? []).map((row) => row.placement_id as string));
}

export async function setPlacementSaved(
  supabase: SupabaseClient,
  profileId: string,
  placementId: string,
  saved: boolean,
): Promise<{ error: string | null }> {
  if (saved) {
    const { error } = await supabase
      .from("saved_placements")
      .insert({ student_id: profileId, placement_id: placementId });
    if (error && error.code !== "23505") return { error: friendlyError(error.message) };
    return { error: null };
  }
  const { error } = await supabase
    .from("saved_placements")
    .delete()
    .eq("student_id", profileId)
    .eq("placement_id", placementId);
  return { error: error ? friendlyError(error.message) : null };
}

export async function listSavedPlacements(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{ placements: Placement[]; error: string | null }> {
  const ids = await getSavedPlacementIds(supabase, profileId);
  if (ids.size === 0) return { placements: [], error: null };
  const { data, error } = await supabase
    .from("placements")
    .select(
      `id, slug, title, department, description, responsibilities, requirements,
       state, city, work_mode, slots, duration_months, start_window,
       stipend_type, stipend_amount, listing_type, training_fee_amount, deadline, status, last_confirmed_at, created_at,
       company:companies (id, name, slug, industry, state, city, address, website, verification_status, verified_at),
       placement_courses (course)`,
    )
    .in("id", [...ids])
    .order("deadline", { ascending: true });
  if (error) return { placements: [], error: error.message };

  type Row = Record<string, unknown> & {
    company: Record<string, unknown> | null;
    placement_courses: { course: string }[] | null;
  };
  const placements = ((data ?? []) as unknown as Row[])
    .filter((row) => row.company)
    .map((row) => {
      const company = row.company as Record<string, unknown>;
      const description = String(row.description ?? "");
      return {
        id: String(row.id),
        slug: String(row.slug),
        company: {
          id: String(company.id),
          name: String(company.name),
          slug: String(company.slug),
          industry: String(company.industry ?? ""),
          state: String(company.state ?? row.state),
          city: String(company.city ?? row.city),
          address: (company.address as string | null) ?? null,
          website: (company.website as string | null) ?? null,
          verificationStatus: company.verification_status as Placement["company"]["verificationStatus"],
          verifiedAt: company.verified_at ? String(company.verified_at).slice(0, 10) : null,
        },
        title: String(row.title),
        department: String(row.department ?? ""),
        description,
        responsibilities: (row.responsibilities as string[]) ?? [],
        requirements: (row.requirements as string[]) ?? [],
        state: String(row.state),
        city: String(row.city),
        workMode: row.work_mode as Placement["workMode"],
        slots: Number(row.slots),
        durationMonths: Number(row.duration_months),
        startWindow: String(row.start_window ?? ""),
        stipendType: row.stipend_type as Placement["stipendType"],
        stipendAmount: (row.stipend_amount as number | null) ?? null,
        listingType: row.listing_type as Placement["listingType"],
        trainingFeeAmount: (row.training_fee_amount as number | null) ?? null,
        deadline: String(row.deadline),
        status: row.status as Placement["status"],
        courses: (row.placement_courses ?? []).map((c) => c.course).sort(),
        isSample: description.trimStart().startsWith("Sample listing."),
        lastConfirmedAt: String(row.last_confirmed_at ?? String(row.created_at).slice(0, 10)),
      } satisfies Placement;
    });
  return { placements, error: null };
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export async function getMyApplicationForPlacement(
  supabase: SupabaseClient,
  profileId: string,
  placementId: string,
): Promise<{ application: { id: string; status: ApplicationStatus } | null; error: string | null }> {
  const { data, error } = await supabase
    .from("applications")
    .select("id, status")
    .eq("student_id", profileId)
    .eq("placement_id", placementId)
    .maybeSingle();
  if (error) return { application: null, error: error.message };
  return { application: data as { id: string; status: ApplicationStatus } | null, error: null };
}

export async function applyToPlacement(
  supabase: SupabaseClient,
  profileId: string,
  placement: Pick<Placement, "id" | "isSample" | "deadline" | "status">,
  coverNote: string,
  documentIds: string[],
): Promise<{ applicationId: string | null; error: string | null }> {
  if (placement.isSample) {
    return {
      applicationId: null,
      error: "This is a sample listing — it is fictional, so applications are not accepted for it.",
    };
  }
  if (placement.status !== "approved" || placement.deadline < new Date().toISOString().slice(0, 10)) {
    return { applicationId: null, error: "Applications for this placement are closed." };
  }

  const id = crypto.randomUUID();
  const { error } = await supabase.from("applications").insert({
    id,
    placement_id: placement.id,
    student_id: profileId,
    status: "applied",
    cover_note: coverNote.trim() || null,
  });
  if (error) {
    if (error.code === "23505") {
      return {
        applicationId: null,
        error: "You have already applied to this placement. Track it from your dashboard.",
      };
    }
    return { applicationId: null, error: friendlyError(error.message) };
  }

  if (documentIds.length > 0) {
    const { error: attachError } = await supabase
      .from("application_documents")
      .insert(documentIds.map((documentId) => ({ application_id: id, document_id: documentId })));
    if (attachError) {
      return {
        applicationId: id,
        error: `Application submitted, but attaching documents failed (${attachError.message}). Email support@siwesmanager.cv so the organisation can still review you.`,
      };
    }
  }
  // Best-effort email to the company (no-op until Resend is configured).
  void notifyEmailEvent(supabase, {
    type: "application_submitted",
    applicationId: id,
  });
  return { applicationId: id, error: null };
}

export async function listMyApplications(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{ applications: ApplicationRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from("applications")
    .select(
      `id, placement_id, student_id, status, cover_note, submitted_at, updated_at,
       placement:placements (id, slug, title, city, state, deadline, status, listing_type, training_fee_amount,
         company:companies (id, name))`,
    )
    .eq("student_id", profileId)
    .order("submitted_at", { ascending: false });
  if (error) return { applications: [], error: error.message };
  const applications = (data ?? []) as unknown as Omit<ApplicationRecord, "events" | "documentIds">[];
  if (applications.length === 0) return { applications: [], error: null };

  const ids = applications.map((a) => a.id);
  const [eventsResult, docsResult] = await Promise.all([
    supabase
      .from("application_events")
      .select("id, application_id, from_status, to_status, note, created_at")
      .in("application_id", ids)
      .order("created_at", { ascending: true }),
    supabase.from("application_documents").select("application_id, document_id").in("application_id", ids),
  ]);

  const eventsByApplication = new Map<string, ApplicationEventRecord[]>();
  for (const event of (eventsResult.data ?? []) as ApplicationEventRecord[]) {
    const list = eventsByApplication.get(event.application_id) ?? [];
    list.push(event);
    eventsByApplication.set(event.application_id, list);
  }
  const docsByApplication = new Map<string, string[]>();
  for (const row of docsResult.data ?? []) {
    const list = docsByApplication.get(row.application_id) ?? [];
    list.push(row.document_id);
    docsByApplication.set(row.application_id, list);
  }

  return {
    applications: applications.map((a) => ({
      ...a,
      events: eventsByApplication.get(a.id) ?? [],
      documentIds: docsByApplication.get(a.id) ?? [],
    })),
    error: eventsResult.error?.message ?? docsResult.error?.message ?? null,
  };
}

export async function withdrawApplication(
  supabase: SupabaseClient,
  applicationId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", applicationId);
  return { error: error ? friendlyError(error.message) : null };
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function listMyNotifications(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{ notifications: NotificationRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, profile_id, type, payload, read_at, created_at")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return { notifications: [], error: error.message };
  return { notifications: (data ?? []) as NotificationRecord[], error: null };
}

export async function getUnreadNotificationCount(
  supabase: SupabaseClient,
  profileId: string,
): Promise<number> {
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", profileId)
    .is("read_at", null);
  return count ?? 0;
}

export async function markNotificationRead(
  supabase: SupabaseClient,
  notificationId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId);
  return { error: error ? friendlyError(error.message) : null };
}

export async function markAllNotificationsRead(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", profileId)
    .is("read_at", null);
  return { error: error ? friendlyError(error.message) : null };
}

import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyEmailEvent } from "./email-notify-client";
import type { ApplicationStatus, DocumentType } from "./types";
import type { ApplicationEventRecord } from "./student";

/**
 * Company applicant review (Week 3). Runs under RLS: a company member only
 * sees applications to their own placements, the applicants' profiles, and
 * the documents attached to those applications (documents table policy in
 * 0001 + storage.objects policy in 0004 for signed URLs). Status changes
 * write the timeline event + student notification via the 0004 triggers;
 * an optional note is attached to the trigger-written event afterwards.
 */

export interface ApplicantDocument {
  id: string;
  doc_type: DocumentType;
  storage_path: string;
  file_name: string;
  uploaded_at: string;
}

export interface ApplicantRecord {
  id: string;
  placement_id: string;
  student_id: string;
  status: ApplicationStatus;
  cover_note: string | null;
  submitted_at: string;
  placementTitle: string;
  student: {
    fullName: string;
    phone: string | null;
    school: string | null;
    course: string | null;
    level: string | null;
    skills: string[];
    preferredStates: string[];
    preferredDurationMonths: number | null;
  };
  documents: ApplicantDocument[];
  events: ApplicationEventRecord[];
}

/** Forward-only review pipeline shown to companies. Terminal = no actions. */
export const NEXT_APPLICATION_STATUSES: Record<ApplicationStatus, ApplicationStatus[]> = {
  applied: ["under_review", "shortlisted", "rejected"],
  under_review: ["shortlisted", "interview", "rejected"],
  shortlisted: ["interview", "accepted", "rejected"],
  interview: ["accepted", "rejected"],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

export async function listApplicants(
  supabase: SupabaseClient,
  placementIds: string[],
): Promise<{ applicants: ApplicantRecord[]; error: string | null }> {
  if (placementIds.length === 0) return { applicants: [], error: null };

  const { data, error } = await supabase
    .from("applications")
    .select("id, placement_id, student_id, status, cover_note, submitted_at")
    .in("placement_id", placementIds)
    .order("submitted_at", { ascending: false });
  if (error) return { applicants: [], error: error.message };
  const applications = (data ?? []) as Omit<
    ApplicantRecord,
    "placementTitle" | "student" | "documents" | "events"
  >[];
  if (applications.length === 0) return { applicants: [], error: null };

  const applicationIds = applications.map((a) => a.id);
  const studentIds = [...new Set(applications.map((a) => a.student_id))];

  const [placementsResult, profilesResult, studentProfilesResult, attachmentsResult, eventsResult] =
    await Promise.all([
      supabase.from("placements").select("id, title").in("id", placementIds),
      supabase.from("profiles").select("id, full_name, phone").in("id", studentIds),
      supabase
        .from("student_profiles")
        .select("profile_id, school, course, level, skills, preferred_states, preferred_duration_months")
        .in("profile_id", studentIds),
      supabase
        .from("application_documents")
        .select("application_id, document_id")
        .in("application_id", applicationIds),
      supabase
        .from("application_events")
        .select("id, application_id, from_status, to_status, note, created_at")
        .in("application_id", applicationIds)
        .order("created_at", { ascending: true }),
    ]);

  const firstError =
    placementsResult.error?.message ??
    profilesResult.error?.message ??
    studentProfilesResult.error?.message ??
    attachmentsResult.error?.message ??
    eventsResult.error?.message ??
    null;

  const documentIds = [...new Set((attachmentsResult.data ?? []).map((a) => a.document_id))];
  let documentsById = new Map<string, ApplicantDocument>();
  if (documentIds.length > 0) {
    const { data: documents, error: documentsError } = await supabase
      .from("documents")
      .select("id, doc_type, storage_path, file_name, uploaded_at")
      .in("id", documentIds);
    if (documentsError) return { applicants: [], error: documentsError.message };
    documentsById = new Map(
      ((documents ?? []) as ApplicantDocument[]).map((d) => [d.id, d]),
    );
  }

  const placementTitles = new Map(
    (placementsResult.data ?? []).map((p) => [p.id as string, p.title as string]),
  );
  const profilesById = new Map((profilesResult.data ?? []).map((p) => [p.id as string, p]));
  const studentProfilesById = new Map(
    (studentProfilesResult.data ?? []).map((p) => [p.profile_id as string, p]),
  );
  const documentsByApplication = new Map<string, ApplicantDocument[]>();
  for (const attachment of attachmentsResult.data ?? []) {
    const document = documentsById.get(attachment.document_id);
    if (!document) continue;
    const list = documentsByApplication.get(attachment.application_id) ?? [];
    list.push(document);
    documentsByApplication.set(attachment.application_id, list);
  }
  const eventsByApplication = new Map<string, ApplicationEventRecord[]>();
  for (const event of (eventsResult.data ?? []) as ApplicationEventRecord[]) {
    const list = eventsByApplication.get(event.application_id) ?? [];
    list.push(event);
    eventsByApplication.set(event.application_id, list);
  }

  return {
    applicants: applications.map((application) => {
      const profile = profilesById.get(application.student_id);
      const studentProfile = studentProfilesById.get(application.student_id);
      return {
        ...application,
        placementTitle: placementTitles.get(application.placement_id) ?? "Placement",
        student: {
          fullName: profile?.full_name ?? "Student",
          phone: profile?.phone ?? null,
          school: studentProfile?.school ?? null,
          course: studentProfile?.course ?? null,
          level: studentProfile?.level ?? null,
          skills: studentProfile?.skills ?? [],
          preferredStates: studentProfile?.preferred_states ?? [],
          preferredDurationMonths: studentProfile?.preferred_duration_months ?? null,
        },
        documents: documentsByApplication.get(application.id) ?? [],
        events: eventsByApplication.get(application.id) ?? [],
      };
    }),
    error: firstError,
  };
}

export async function setApplicationStatus(
  supabase: SupabaseClient,
  application: Pick<ApplicantRecord, "id" | "status">,
  status: ApplicationStatus,
  note: string,
): Promise<{ error: string | null; noteError: string | null }> {
  if (!NEXT_APPLICATION_STATUSES[application.status].includes(status)) {
    return {
      error: `An application that is ${application.status.replace("_", " ")} cannot move to ${status.replace("_", " ")}.`,
      noteError: null,
    };
  }
  const { error } = await supabase
    .from("applications")
    .update({ status })
    .eq("id", application.id);
  if (error) return { error: error.message, noteError: null };

  // The 0004 trigger wrote the timeline event + student notification.
  // Attach the optional note (e.g. interview details) to that event.
  let noteError: string | null = null;
  if (note.trim()) {
    const { data: latest } = await supabase
      .from("application_events")
      .select("id")
      .eq("application_id", application.id)
      .eq("to_status", status)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latest) {
      const { error: updateError } = await supabase
        .from("application_events")
        .update({ note: note.trim() })
        .eq("id", latest.id);
      noteError = updateError ? updateError.message : null;
    }
  }
  // Best-effort email to the student (no-op until Resend is configured).
  void notifyEmailEvent(supabase, {
    type: "application_status_changed",
    applicationId: application.id,
  });
  return { error: null, noteError };
}

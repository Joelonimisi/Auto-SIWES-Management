/**
 * Shared domain types for Auto-SIWES-Management.
 * These mirror supabase/migrations/0001_init.sql — keep them in sync.
 */

export type UserRole = "student" | "company" | "admin";

export type VerificationStatus = "pending" | "verified" | "rejected" | "suspended";

export type PlacementStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "closed";

export type StipendType = "paid" | "unpaid" | "negotiable";

export type WorkMode = "onsite" | "hybrid" | "remote";

export type ApplicationStatus =
  | "applied"
  | "under_review"
  | "shortlisted"
  | "interview"
  | "accepted"
  | "rejected"
  | "withdrawn";

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: "Applied",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  accepted: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

/** Ordered happy-path statuses shown in the student tracker. */
export const APPLICATION_TRACKER_STEPS: ApplicationStatus[] = [
  "applied",
  "under_review",
  "shortlisted",
  "interview",
  "accepted",
];

export type DocumentType =
  | "cv"
  | "placement_letter"
  | "transcript"
  | "passport_photo"
  | "other";

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  cv: "CV",
  placement_letter: "School placement / introduction letter",
  transcript: "Transcript",
  passport_photo: "Passport photograph",
  other: "Other document",
};

export interface Company {
  id: string;
  name: string;
  slug: string;
  industry: string;
  state: string;
  city: string;
  address: string | null;
  website: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
}

export interface Placement {
  id: string;
  slug: string;
  company: Company;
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
  /** Monthly stipend in naira, when stipendType is "paid". */
  stipendAmount: number | null;
  /** ISO date string (yyyy-mm-dd). Applications close after this date. */
  deadline: string;
  status: PlacementStatus;
  courses: string[];
  /**
   * True for the fictional seed listings (detected from the "Sample listing."
   * description prefix when mapped from the database). Sample labelling in
   * the UI keys off this flag, so it disappears automatically once real
   * listings replace the seed rows.
   */
  isSample: boolean;
  /** ISO date string of the last time admin/company confirmed this listing. */
  lastConfirmedAt: string;
}

export interface Application {
  id: string;
  placementId: string;
  studentId: string;
  status: ApplicationStatus;
  coverNote: string | null;
  submittedAt: string;
}

export interface ApplicationEvent {
  id: string;
  applicationId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note: string | null;
  createdAt: string;
}

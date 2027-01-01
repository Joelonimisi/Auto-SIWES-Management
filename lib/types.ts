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

/**
 * Listing category (migration 0006). "placement" is a free SIWES
 * placement — students never pay. "training" is a paid training
 * programme from a verified organisation, allowed only with the total
 * fee stated upfront and clearly labelled; no extra charges.
 */
export type ListingType = "placement" | "training";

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
  listingType: ListingType;
  /** Total fee in naira for "training" listings; null for placements. */
  trainingFeeAmount: number | null;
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

export type ReportTargetType = "placement" | "company";

export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed";

/**
 * Report reason categories. Stored as slugs in reports.reason (free text in
 * the schema, capped at 60 chars by migration 0005). `asked_for_fee` is the
 * platform's hard-rule violation and is prioritised in the admin queue.
 */
export const REPORT_REASONS = [
  {
    value: "asked_for_fee",
    label: "Asked me for a fee / extra payment",
    hint: "Students never pay for a placement, and paid training may not charge beyond its stated total fee. Tell us who asked, how much, and how (WhatsApp, call, in person).",
  },
  {
    value: "fake_or_scam",
    label: "Looks fake or like a scam",
    hint: "The organisation or listing does not seem real.",
  },
  {
    value: "misleading",
    label: "Misleading information",
    hint: "Stipend, location, duration, or duties do not match reality.",
  },
  {
    value: "already_filled",
    label: "Slots already filled / no longer available",
    hint: "The organisation says there is no space, but the listing is still up.",
  },
  {
    value: "discrimination",
    label: "Discrimination or harassment",
    hint: "Unfair treatment based on gender, religion, tribe, disability, or similar.",
  },
  {
    value: "other",
    label: "Something else",
    hint: "Describe the problem below.",
  },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export const REPORT_REASON_LABELS: Record<string, string> = Object.fromEntries(
  REPORT_REASONS.map((reason) => [reason.value, reason.label]),
);

export interface ApplicationEvent {
  id: string;
  applicationId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note: string | null;
  createdAt: string;
}

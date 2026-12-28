"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApplicationStatusBadge } from "@/components/badges";
import { ApplicationTimeline } from "@/components/application-tracker";
import {
  FormError,
  FormNotice,
  inputClasses,
  labelClasses,
  secondaryButtonClasses,
} from "@/components/form-fields";
import { useAuth } from "@/lib/auth";
import {
  NEXT_APPLICATION_STATUSES,
  listApplicants,
  setApplicationStatus,
  type ApplicantRecord,
} from "@/lib/applicants";
import { getMyCompany, listCompanyPlacements, type PlacementRecord } from "@/lib/company";
import { formatDate } from "@/lib/format";
import { getDocumentSignedUrl } from "@/lib/student";
import {
  APPLICATION_STATUS_LABELS,
  DOCUMENT_TYPE_LABELS,
  type ApplicationStatus,
} from "@/lib/types";

const STATUS_FILTERS: { value: ApplicationStatus | "all"; label: string }[] = [
  { value: "all", label: "All statuses" },
  ...(Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]).map((status) => ({
    value: status as ApplicationStatus | "all",
    label: APPLICATION_STATUS_LABELS[status],
  })),
];

/**
 * Applicant review for the signed-in company. When placementId is given,
 * only that placement's applicants show (per-placement route).
 */
export function ApplicantsReview({ placementId }: { placementId?: string }) {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [hasCompany, setHasCompany] = useState<boolean | null>(null);
  const [placements, setPlacements] = useState<PlacementRecord[]>([]);
  const [applicants, setApplicants] = useState<ApplicantRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "all">("all");
  const [placementFilter, setPlacementFilter] = useState<string>(placementId ?? "all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const { company, error: companyError } = await getMyCompany(supabase, profile.id);
    if (companyError) {
      setError(companyError);
      setLoading(false);
      return;
    }
    if (!company) {
      setHasCompany(false);
      setLoading(false);
      return;
    }
    setHasCompany(true);
    const { placements: mine, error: placementsError } = await listCompanyPlacements(
      supabase,
      company.id,
    );
    setPlacements(mine);
    const ids = placementId ? [placementId] : mine.map((p) => p.id);
    const { applicants: rows, error: applicantsError } = await listApplicants(supabase, ids);
    setApplicants(rows);
    setError(placementsError ?? applicantsError);
    setLoading(false);
  }, [supabase, profile, placementId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabase || !profile) return;
      const { company, error: companyError } = await getMyCompany(supabase, profile.id);
      if (cancelled) return;
      if (companyError) {
        setError(companyError);
        setLoading(false);
        return;
      }
      if (!company) {
        setHasCompany(false);
        setLoading(false);
        return;
      }
      setHasCompany(true);
      const { placements: mine, error: placementsError } = await listCompanyPlacements(
        supabase,
        company.id,
      );
      if (cancelled) return;
      setPlacements(mine);
      const ids = placementId ? [placementId] : mine.map((p) => p.id);
      const { applicants: rows, error: applicantsError } = await listApplicants(supabase, ids);
      if (cancelled) return;
      setApplicants(rows);
      setError(placementsError ?? applicantsError);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile, placementId]);

  const visible = useMemo(
    () =>
      applicants.filter(
        (a) =>
          (statusFilter === "all" || a.status === statusFilter) &&
          (placementFilter === "all" || a.placement_id === placementFilter),
      ),
    [applicants, statusFilter, placementFilter],
  );

  async function handleStatus(applicant: ApplicantRecord, status: ApplicationStatus) {
    if (!supabase) return;
    setBusyId(applicant.id);
    setError(null);
    setNotice(null);
    const { error: statusError, noteError } = await setApplicationStatus(
      supabase,
      applicant,
      status,
      notes[applicant.id] ?? "",
    );
    setBusyId(null);
    if (statusError) {
      setError(statusError);
      return;
    }
    setNotice(
      `${applicant.student.fullName} moved to ${APPLICATION_STATUS_LABELS[status]}. The student has been notified.` +
        (noteError ? ` (Note could not be saved: ${noteError})` : ""),
    );
    setNotes((current) => ({ ...current, [applicant.id]: "" }));
    await load();
  }

  async function handleOpenDocument(storagePath: string) {
    if (!supabase) return;
    const { url, error: urlError } = await getDocumentSignedUrl(supabase, storagePath);
    if (urlError || !url) {
      setError(
        urlError ??
          "Could not open that document. If this persists, the Week 3 migration (0004) may not have been run yet.",
      );
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  if (loading) {
    return (
      <p role="status" className="text-sm text-neutral-500">
        Loading applicants…
      </p>
    );
  }

  if (hasCompany === false) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
        <p className="text-sm leading-6 text-neutral-600">
          Register your organisation first — applicants appear here once you
          post placements and students apply.
        </p>
        <Link
          href="/company/dashboard"
          className="mt-4 inline-block rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
        >
          Register organisation
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="space-y-3">
        <FormError message={error} />
        <FormNotice message={notice} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {!placementId && (
          <div>
            <label htmlFor="placement-filter" className={labelClasses}>
              Placement
            </label>
            <select
              id="placement-filter"
              value={placementFilter}
              onChange={(e) => setPlacementFilter(e.target.value)}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="all">All placements</option>
              {placements.map((placement) => (
                <option key={placement.id} value={placement.id}>
                  {placement.title}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="status-filter" className={labelClasses}>
            Status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | "all")}
            className={`${inputClasses} mt-1.5`}
          >
            {STATUS_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-4 text-sm text-neutral-600">
        {visible.length} applicant{visible.length === 1 ? "" : "s"}
        {applicants.length !== visible.length ? ` of ${applicants.length}` : ""}
      </p>

      {visible.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
          <p className="text-sm leading-6 text-neutral-600">
            {applicants.length === 0
              ? "No applications yet. When students apply to your live placements, they will appear here with their profile and documents."
              : "No applicants match these filters."}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {visible.map((applicant) => {
            const expanded = expandedId === applicant.id;
            const nextStatuses = NEXT_APPLICATION_STATUSES[applicant.status];
            return (
              <article
                key={applicant.id}
                className="rounded-xl border border-neutral-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-neutral-900">
                      {applicant.student.fullName}
                    </h2>
                    <p className="mt-0.5 text-sm text-neutral-600">
                      {[applicant.student.course, applicant.student.level, applicant.student.school]
                        .filter(Boolean)
                        .join(" · ") || "Profile incomplete"}{" "}
                      · Applied {formatDate(applicant.submitted_at.slice(0, 10))}
                    </p>
                    {!placementId && (
                      <p className="text-sm text-neutral-600">
                        For: <span className="font-medium">{applicant.placementTitle}</span>
                      </p>
                    )}
                  </div>
                  <ApplicationStatusBadge status={applicant.status} />
                </div>

                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpandedId(expanded ? null : applicant.id)}
                  className="mt-3 text-sm font-semibold text-emerald-800 hover:text-emerald-900"
                >
                  {expanded ? "Hide details" : "Review applicant"}
                </button>

                {expanded && (
                  <div className="mt-4 space-y-5 border-t border-neutral-100 pt-4">
                    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-neutral-500">Phone</dt>
                        <dd className="mt-0.5 font-medium text-neutral-800">
                          {applicant.student.phone ?? "Not provided"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-neutral-500">Preferred states</dt>
                        <dd className="mt-0.5 font-medium text-neutral-800">
                          {applicant.student.preferredStates.join(", ") || "Not set"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-neutral-500">Preferred duration</dt>
                        <dd className="mt-0.5 font-medium text-neutral-800">
                          {applicant.student.preferredDurationMonths
                            ? `${applicant.student.preferredDurationMonths} months`
                            : "Not set"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-neutral-500">Skills</dt>
                        <dd className="mt-0.5 font-medium text-neutral-800">
                          {applicant.student.skills.join(", ") || "Not listed"}
                        </dd>
                      </div>
                    </dl>

                    {applicant.cover_note && (
                      <p className="rounded-lg bg-neutral-50 px-4 py-3 text-sm leading-6 text-neutral-700">
                        <span className="font-medium text-neutral-900">Cover note:</span>{" "}
                        {applicant.cover_note}
                      </p>
                    )}

                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900">Submitted documents</h3>
                      {applicant.documents.length === 0 ? (
                        <p className="mt-1 text-sm text-neutral-600">No documents attached.</p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {applicant.documents.map((document) => (
                            <li
                              key={document.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 px-3 py-2.5 text-sm"
                            >
                              <span className="min-w-0">
                                <span className="font-medium text-neutral-900">
                                  {DOCUMENT_TYPE_LABELS[document.doc_type]}
                                </span>
                                <span className="block truncate text-xs text-neutral-500">
                                  {document.file_name}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleOpenDocument(document.storage_path)}
                                className={secondaryButtonClasses}
                              >
                                Open
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-2 text-xs leading-5 text-neutral-500">
                        Documents open through short-lived private links. Only
                        files this student attached to your placement are visible.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900">Timeline</h3>
                      <div className="mt-2">
                        <ApplicationTimeline events={applicant.events} />
                      </div>
                    </div>

                    {nextStatuses.length > 0 ? (
                      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                        <label htmlFor={`note-${applicant.id}`} className={labelClasses}>
                          Note to student (optional, shown on their timeline)
                        </label>
                        <textarea
                          id={`note-${applicant.id}`}
                          value={notes[applicant.id] ?? ""}
                          onChange={(e) =>
                            setNotes((current) => ({ ...current, [applicant.id]: e.target.value }))
                          }
                          rows={2}
                          maxLength={500}
                          className={`${inputClasses} mt-1.5`}
                          placeholder="e.g. Interview on Monday 10am at our Lokoja office. Bring your school ID."
                        />
                        <div className="mt-3 flex flex-wrap gap-2">
                          {nextStatuses.map((status) => (
                            <button
                              key={status}
                              type="button"
                              disabled={busyId === applicant.id}
                              onClick={() => void handleStatus(applicant, status)}
                              className={
                                status === "rejected"
                                  ? "rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                                  : status === "accepted"
                                    ? "rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
                                    : "rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
                              }
                            >
                              {busyId === applicant.id
                                ? "Updating…"
                                : `Move to ${APPLICATION_STATUS_LABELS[status]}`}
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-xs leading-5 text-neutral-500">
                          The student is notified immediately. Never ask a
                          student for money at any stage.
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-neutral-600">
                        This application is closed ({APPLICATION_STATUS_LABELS[applicant.status]}).
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
